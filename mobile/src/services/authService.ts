import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from './api';
import { STORAGE_KEYS } from '../utils/constants';
import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: any;
  accessToken: string;
  refreshToken: string;
}

class AuthService {
  async register(registerData: RegisterData): Promise<AuthResponse> {
    const { data } = await axios.post(`${API_BASE_URL}/auth/register`, registerData);
    await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.accessToken);
    await AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(data.user));
    return data;
  }

  async login(loginData: LoginData): Promise<AuthResponse> {
    const { data } = await axios.post(`${API_BASE_URL}/auth/login`, loginData);
    await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.accessToken);
    await AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(data.user));
    return data;
  }

  async logout(): Promise<void> {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.ACCESS_TOKEN,
      STORAGE_KEYS.REFRESH_TOKEN,
      STORAGE_KEYS.USER_DATA,
    ]);
  }

  async getCurrentUser(): Promise<any> {
    const { data } = await axios.get(`${API_BASE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)}`,
      },
    });
    return data;
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
      refreshToken,
    });
    await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.accessToken);
    return data;
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    return !!token;
  }

  async getStoredUser(): Promise<any | null> {
    const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
    return userData ? JSON.parse(userData) : null;
  }

  /** Merge partial fields into the stored user and persist to AsyncStorage */
  async updateStoredUser(partial: Record<string, any>): Promise<any> {
    const existing = await this.getStoredUser();
    const updated = { ...(existing || {}), ...partial };
    await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(updated));
    return updated;
  }
}

export const authService = new AuthService();







