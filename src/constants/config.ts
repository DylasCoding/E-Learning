export const APP_CONFIG = {
  appName: 'Nét Học',
  apiBaseUrl: process.env.EXPO_PUBLIC_API_URL ?? (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3049/v1'),
  useMockApi: process.env.NODE_ENV !== 'production' && process.env.EXPO_PUBLIC_USE_MOCK_API === 'true',
  mockDelayMs: 320,
  requestTimeoutMs: 15_000,
} as const;
