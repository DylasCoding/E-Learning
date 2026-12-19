import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Image as ExpoImage } from 'expo-image';
import { cssInterop } from 'nativewind';
import { useEffect, type PropsWithChildren } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import { ToastHost } from '@/components/ui/ToastHost';
import { APP_CONFIG } from '@/constants/config';
import { clearRemoteDb, installRemoteActions, syncRemoteDb } from '@/mocks/remote';
import { useAuthStore } from '@/store/useAuthStore';

// Against the real API, screen data comes from the backend instead of built-in fixtures.
if (!APP_CONFIG.useMockApi) installRemoteActions();

// Enable NativeWind `className` interop on third-party native primitives globally
cssInterop(SafeAreaView, { className: 'style' });
cssInterop(ExpoImage, { className: 'style' });

function WebResponsiveShell({ children }: PropsWithChildren) {
  const { width } = useWindowDimensions();
  const isWideWeb = width > 480;

  if (!isWideWeb) {
    return (
      <View className="flex-1 bg-background">
        {children}
        <ToastHost />
      </View>
    );
  }

  return (
    <View className="flex-1 items-center bg-[#e2e8f0]">
      <View
        className="w-full flex-1 overflow-hidden bg-background"
        style={{
          maxWidth: 430,
          shadowColor: '#0f172a',
          shadowOpacity: 0.12,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 8 },
        }}>
        {children}
        <ToastHost />
      </View>
    </View>
  );
}

/**
 * Root composition wrapper for app-level providers:
 * - NativeWind cssInterop for SafeAreaView & expo-image
 * - Inter Google Fonts loader (matching Figma Nét Học typography)
 * - Auth session hydration
 * - SafeAreaProvider with initialWindowMetrics (prevents 0px top jump on mobile)
 * - Responsive mobile canvas isolated to Web only (avoids native root re-renders)
 * - Global ToastHost (all 13 Figma toast overlays)
 */
export function AppProviders({ children }: PropsWithChildren) {
  const hydrate = useAuthStore((s) => s.hydrate);
  const hydrated = useAuthStore((s) => s.hydrated);
  const userId = useAuthStore((s) => s.user?.id);

  useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Load the signed-in user's data from the API, and drop it on logout.
  useEffect(() => {
    if (APP_CONFIG.useMockApi || !hydrated) return;
    if (userId) void syncRemoteDb();
    else clearRemoteDb();
  }, [hydrated, userId]);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {Platform.OS === 'web' ? (
        <WebResponsiveShell>{children}</WebResponsiveShell>
      ) : (
        <View className="flex-1 bg-background">
          {children}
          <ToastHost />
        </View>
      )}
    </SafeAreaProvider>
  );
}
