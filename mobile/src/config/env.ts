const publicApiUrl = process.env.EXPO_PUBLIC_API_URL;

export const env = {
  apiBaseUrl: publicApiUrl ? `${publicApiUrl}/api` : '',
  socketBaseUrl: publicApiUrl ?? '',
} as const;
