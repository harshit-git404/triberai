import { apiClient } from '../../../services/api/client';
import type { User } from '../../auth/types';

export type UpdateProfileInput = {
  name: string;
  bio: string;
  interests: string;
};

type BackendUser = {
  id: string;
  bio?: string | null;
  createdAt?: string;
  email: string;
  interests?: Record<string, number> | string[] | null;
  name: string;
  avatar?: string | null;
  avatarUrl?: string | null;
};

function parseInterests(interests: string): string[] {
  return interests
    .split(',')
    .map((interest) => interest.trim())
    .filter(Boolean);
}

function buildInterestMap(interests: string): Record<string, number> {
  return parseInterests(interests).reduce<Record<string, number>>(
    (accumulator, interest) => {
      accumulator[interest] = 1;
      return accumulator;
    },
    {},
  );
}

function normalizeInterests(interests: BackendUser['interests']): string[] {
  if (Array.isArray(interests)) {
    return interests.filter(Boolean);
  }

  if (interests && typeof interests === 'object') {
    return Object.keys(interests);
  }

  return [];
}

function mapUser(user: BackendUser): User {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl ?? user.avatar ?? undefined,
    bio: user.bio ?? undefined,
    interests: normalizeInterests(user.interests),
    createdAt: user.createdAt,
  };
}

export async function updateProfile(
  userId: string,
  data: UpdateProfileInput,
): Promise<User> {
  const response = await apiClient.put<BackendUser>(`/users/${userId}`, {
    name: data.name,
    bio: data.bio,
    interests: buildInterestMap(data.interests),
  });

  return mapUser(response.data);
}
