import {
  getMe,
  login as loginRequest,
  refreshToken as refreshTokenRequest,
} from '../api/auth.api';
import { secureStorage } from '../../../services/storage/secure-store';
import {
  clearApiClientAccessToken,
  setApiClientAccessToken,
} from '../../../services/api/client';
import { useSyncExternalStore } from 'react';
import type { AuthState, User } from '../types';
import { AUTH_STORAGE_KEYS } from '../types';

class AuthStore {
  private state: AuthState = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
  };
  private listeners = new Set<() => void>();

  getState(): AuthState {
    return this.state;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  };

  private setState(partial: Partial<AuthState>) {
    this.state = {
      ...this.state,
      ...partial,
    };

    this.listeners.forEach((listener) => listener());
  }

  updateUser(userData: Partial<User>) {
    if (!this.state.user) {
      return;
    }

    this.setState({
      user: {
        ...this.state.user,
        ...userData,
      },
    });
  }

  async login(email: string, password: string): Promise<User> {
    this.setState({ isLoading: true });

    try {
      const authResponse = await loginRequest(email, password);

      await secureStorage.setItem(
        AUTH_STORAGE_KEYS.accessToken,
        authResponse.accessToken,
      );
      await secureStorage.setItem(
        AUTH_STORAGE_KEYS.refreshToken,
        authResponse.refreshToken,
      );

      setApiClientAccessToken(authResponse.accessToken);

      const user = await getMe();

      this.setState({
        user,
        isAuthenticated: true,
        isLoading: false,
      });

      return user;
    } catch (error) {
      this.setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      throw error;
    }
  }

  async logout() {
    await secureStorage.deleteItem(AUTH_STORAGE_KEYS.accessToken);
    await secureStorage.deleteItem(AUTH_STORAGE_KEYS.refreshToken);
    clearApiClientAccessToken();

    this.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  }

  async loadUser(): Promise<User | null> {
    this.setState({ isLoading: true });

    try {
      const accessToken = await secureStorage.getItem(AUTH_STORAGE_KEYS.accessToken);

      if (!accessToken) {
        clearApiClientAccessToken();
        this.setState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
        return null;
      }

      setApiClientAccessToken(accessToken);

      try {
        const user = await getMe();

        this.setState({
          user,
          isAuthenticated: true,
          isLoading: false,
        });

        return user;
      } catch {
        const refreshedAccessToken = await this.refreshAccessToken();

        if (!refreshedAccessToken) {
          return null;
        }

        const user = await getMe();

        this.setState({
          user,
          isAuthenticated: true,
          isLoading: false,
        });

        return user;
      }
    } catch (error) {
      await this.logout();
      throw error;
    }
  }

  async refreshAccessToken(): Promise<string | null> {
    try {
      const storedRefreshToken = await secureStorage.getItem(
        AUTH_STORAGE_KEYS.refreshToken,
      );

      if (!storedRefreshToken) {
        await this.logout();
        return null;
      }

      const response = await refreshTokenRequest(storedRefreshToken);

      await secureStorage.setItem(
        AUTH_STORAGE_KEYS.accessToken,
        response.accessToken,
      );
      await secureStorage.setItem(
        AUTH_STORAGE_KEYS.refreshToken,
        response.refreshToken,
      );

      setApiClientAccessToken(response.accessToken);

      return response.accessToken;
    } catch {
      await this.logout();
      return null;
    }
  }
}

export const authStore = new AuthStore();

export function useAuthState() {
  return useSyncExternalStore(
    authStore.subscribe,
    () => authStore.getState(),
    () => authStore.getState(),
  );
}
