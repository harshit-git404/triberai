import { apiClient } from '../../../services/api/client';
import type {
  AuthResponse,
  RefreshTokenResponse,
  RegisterInput,
  User,
} from '../types';

type BackendUser = {
  id: string;
  email: string;
  name: string;
  avatar?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  profession?: string | null;
  age?: number | null;
  interests?: Record<string, number> | null;
  createdAt?: string;
};

function mapUser(user: BackendUser): User {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl ?? user.avatar ?? undefined,
    bio: user.bio ?? undefined,
    profession: user.profession ?? undefined,
    age: user.age ?? undefined,
    interests: user.interests ? Object.keys(user.interests) : [],
    createdAt: user.createdAt,
  };
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const response = await apiClient.post<{
    user: BackendUser;
    accessToken: string;
    refreshToken: string;
  }>('/auth/login', {
    email,
    password,
  });

  return {
    user: mapUser(response.data.user),
    accessToken: response.data.accessToken,
    refreshToken: response.data.refreshToken,
  };
}

export async function register(data: RegisterInput): Promise<AuthResponse> {
  const response = await apiClient.post<{
    user: BackendUser;
    accessToken: string;
    refreshToken: string;
  }>('/auth/register', data);

  return {
    user: mapUser(response.data.user),
    accessToken: response.data.accessToken,
    refreshToken: response.data.refreshToken,
  };
}

export async function getMe(): Promise<User> {
  const response = await apiClient.get<BackendUser>('/auth/me');
  return mapUser(response.data);
}

export async function refreshToken(
  refreshTokenValue: string,
): Promise<RefreshTokenResponse> {
  const response = await apiClient.post<RefreshTokenResponse>('/auth/refresh-token', {
    refreshToken: refreshTokenValue,
  });

  return response.data;
}
