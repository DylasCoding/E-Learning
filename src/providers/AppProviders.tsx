import type { PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

/**
 * Root composition wrapper for app-level providers
 * (e.g. SafeAreaProvider, QueryClientProvider, AuthProvider, ToastProvider).
 * Wrap the root layout in `src/app/_layout.tsx` with `<AppProviders>` when ready.
 */
export function AppProviders({ children }: PropsWithChildren) {
  return <SafeAreaProvider>{children}</SafeAreaProvider>;
}
