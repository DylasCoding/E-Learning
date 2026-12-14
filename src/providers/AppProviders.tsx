import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { useEffect, type PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastHost } from '@/components/ui/ToastHost';
import { useAuthStore } from '@/store/useAuthStore';

/**
 * Root composition wrapper for app-level providers:
 * - Inter Google Fonts loader (matching Figma Nét Học typography)
 * - Auth session hydration
 * - SafeAreaProvider
 * - Global ToastHost (all 13 Figma toast overlays)
 */
export function AppProviders({ children }: PropsWithChildren) {
  const hydrate = useAuthStore((s) => s.hydrate);

  useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <SafeAreaProvider>
      {children}
      <ToastHost />
    </SafeAreaProvider>
  );
}
