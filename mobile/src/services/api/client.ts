import axios from 'axios';

import { env } from '../../config/env';
import { AUTH_STORAGE_KEYS } from '../../features/auth/types';
import { secureStorage } from '../storage/secure-store';

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export function setApiClientAccessToken(token: string) {
  apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
}

export function clearApiClientAccessToken() {
  delete apiClient.defaults.headers.common.Authorization;
}

apiClient.interceptors.request.use(async (config) => {
  const token = await secureStorage.getItem(AUTH_STORAGE_KEYS.accessToken);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }

  return config;
});

export default apiClient;
