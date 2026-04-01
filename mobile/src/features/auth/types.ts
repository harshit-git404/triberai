export type User = {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  bio?: string;
  profession?: string;
  age?: number;
  interests?: string[];
  createdAt?: string;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
};

export type RegisterInput = {
  email: string;
  password: string;
  name: string;
};

export type RefreshTokenResponse = {
  accessToken: string;
  refreshToken: string;
  refreshTokenId?: string;
};

export type AuthState = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};

export const AUTH_STORAGE_KEYS = {
  accessToken: 'accessToken',
  refreshToken: 'refreshToken',
} as const;
