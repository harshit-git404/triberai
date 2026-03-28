/**
 * Web Auth Service — Fix #6: Token Storage + Refresh + 401 Handling
 * Stores JWT in localStorage, handles token refresh, exposes auth state.
 */

const API_URL = import.meta.env.VITE_API_URL || '';

export const AUTH_KEYS = {
  ACCESS_TOKEN: 'socialai_access_token',
  REFRESH_TOKEN: 'socialai_refresh_token',
  USER: 'socialai_user',
} as const;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  profession?: string;
  age?: number;
  interests?: Record<string, number>;
  photos?: string[];
  connectionsCount?: number;
  emailVerified?: boolean;
}

class WebAuthService {
  // ── Token accessors ──────────────────────────────────────────────

  getToken(): string | null {
    return localStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(AUTH_KEYS.REFRESH_TOKEN);
  }

  getUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(AUTH_KEYS.USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // ── Auth API calls ──────────────────────────────────────────────

  async login(email: string, password: string): Promise<AuthUser> {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).message || 'Login failed. Check your credentials.');
    }

    const data = await res.json();
    this._storeSession(data);
    return data.user as AuthUser;
  }

  async register(name: string, email: string, password: string): Promise<AuthUser> {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).message || 'Registration failed. Please try again.');
    }

    const data = await res.json();
    this._storeSession(data);
    return data.user as AuthUser;
  }

  async loginWithGoogle(token: string): Promise<AuthUser> {
    const res = await fetch(`${API_URL}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).message || 'Google sign-in failed. Please try again.');
    }

    const data = await res.json();
    this._storeSession(data);
    return data.user as AuthUser;
  }

  /**
   * Silently refresh the access token using the stored refresh token.
   * Returns the new access token on success, null on failure.
   */
  async refreshToken(): Promise<string | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;

    try {
      const res = await fetch(`${API_URL}/api/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        this.clearSession();
        window.dispatchEvent(new Event('auth:logout'));
        return null;
      }

      const data = await res.json();
      localStorage.setItem(AUTH_KEYS.ACCESS_TOKEN, data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem(AUTH_KEYS.REFRESH_TOKEN, data.refreshToken);
      }
      return data.accessToken as string;
    } catch {
      this.clearSession();
      window.dispatchEvent(new Event('auth:logout'));
      return null;
    }
  }

  logout(): void {
    this.clearSession();
    // Notify the rest of the app (App.tsx listens for this)
    window.dispatchEvent(new Event('auth:logout'));
  }

  updateStoredUser(partial: Partial<AuthUser>): void {
    const current = this.getUser();
    if (current) {
      localStorage.setItem(AUTH_KEYS.USER, JSON.stringify({ ...current, ...partial }));
    }
  }

  // ── Private helpers ──────────────────────────────────────────────

  private _storeSession(data: { user: AuthUser; accessToken: string; refreshToken: string }) {
    localStorage.setItem(AUTH_KEYS.ACCESS_TOKEN, data.accessToken);
    localStorage.setItem(AUTH_KEYS.REFRESH_TOKEN, data.refreshToken);
    // Strip password before storing
    const { ...safeUser } = data.user as any;
    delete safeUser.password;
    localStorage.setItem(AUTH_KEYS.USER, JSON.stringify(safeUser));
  }

  clearSession(): void {
    localStorage.removeItem(AUTH_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(AUTH_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(AUTH_KEYS.USER);
  }
}

export const webAuthService = new WebAuthService();
