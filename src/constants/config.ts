import { Platform } from 'react-native';

// Local API: the Android emulator reaches the host machine through 10.0.2.2.
const LOCAL_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3049/v1' : 'http://localhost:3049/v1';

export const APP_CONFIG = {
  appName: 'Nét Học',
  apiBaseUrl: process.env.EXPO_PUBLIC_API_URL ?? LOCAL_API_URL,
  // The real backend is the default. Set EXPO_PUBLIC_USE_MOCK_API=true for offline fixtures.
  useMockApi: process.env.EXPO_PUBLIC_USE_MOCK_API === 'true',
  mockDelayMs: 320,
  requestTimeoutMs: 15_000,
} as const;
