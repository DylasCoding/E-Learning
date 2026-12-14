export const APP_CONFIG = {
  appName: 'E-Learning',
  apiBaseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://api.example.com',
  requestTimeoutMs: 15_000,
} as const;
