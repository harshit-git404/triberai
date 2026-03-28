import { useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { socketService } from '../services/socketService';
import { notificationService } from '../services/notificationService';
import type { RegisterData, LoginData } from '../services/authService';

export const useAuth = () => {
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const isAuth = await authService.isAuthenticated();
      if (isAuth) {
        const userData = await authService.getCurrentUser();
        setUser(userData);
        setIsAuthenticated(true);
        
        // Initialize services after authentication
        await socketService.connect();
        await notificationService.requestPermission();
        const token = await notificationService.getToken();
        if (token) {
          // Send token to backend
          console.log('FCM Token:', token);
        }
      } else {
        const storedUser = await authService.getStoredUser();
        if (storedUser) {
          setUser(storedUser);
          setIsAuthenticated(true);
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (loginData: LoginData) => {
    try {
      const data = await authService.login(loginData);
      setUser(data.user);
      setIsAuthenticated(true);
      
      // Initialize services after login
      await socketService.connect();
      await notificationService.requestPermission();
      const token = await notificationService.getToken();
      if (token) {
        console.log('FCM Token:', token);
      }
      
      return data;
    } catch (error) {
      throw error;
    }
  }, []);

  const register = useCallback(async (registerData: RegisterData) => {
    try {
      const data = await authService.register(registerData);
      setUser(data.user);
      setIsAuthenticated(true);
      
      // Initialize services after registration
      await socketService.connect();
      await notificationService.requestPermission();
      const token = await notificationService.getToken();
      if (token) {
        console.log('FCM Token:', token);
      }
      
      return data;
    } catch (error) {
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
      socketService.disconnect();
      await notificationService.deleteToken();
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }, []);

  /** Merge partial fields into the user state and persist to AsyncStorage */
  const updateUser = useCallback(async (partial: Record<string, any>) => {
    const updated = await authService.updateStoredUser(partial);
    setUser(updated);
    return updated;
  }, []);

  return {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    checkAuth,
    updateUser,
  };
};







