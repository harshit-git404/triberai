// API Configuration
export const API_BASE_URL = __DEV__
  ? 'http://192.168.56.1:4000/api'  // Backend runs on port 4000 for local network
  : 'https://api.socialai.app/api';

export const SOCKET_URL = __DEV__
  ? 'http://192.168.56.1:4000'  // Backend runs on port 4000 for local network
  : 'https://api.socialai.app';

// Storage Keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER_DATA: 'userData',
  SUBSCRIPTION_TIER: 'subscriptionTier',
} as const;

// App Configuration
export const APP_CONFIG = {
  NAME: 'SocialAI',
  VERSION: '1.0.0',
  TIMEOUT: 10000,
} as const;

// Subscription Tiers
export const SUBSCRIPTION_TIERS = {
  FREE: 'free',
  BASIC: 'basic',
  PRO: 'pro',
} as const;

// Feature Flags
export const FEATURE_FLAGS = {
  ENABLE_BIOMETRIC_AUTH: true,
  ENABLE_OFFLINE_MODE: true,
  ENABLE_PUSH_NOTIFICATIONS: true,
} as const;







