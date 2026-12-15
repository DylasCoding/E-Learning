import { router, usePathname } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/services/api/query';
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

import { downloads } from '@/services/storage/lessons';
import { Offline } from '@/features/classes';
import { Button } from '@/components/ui/Button';
import { ToastHost } from '@/components/ui/ToastHost';
import { useAuthStore } from '@/store/useAuthStore';

// Enable NativeWind `className` interop on third-party native primitives globally
cssInterop(SafeAreaView, { className: 'style' });
cssInterop(ExpoImage, { className: 'style' });

function WebResponsiveShell({ children }: PropsWithChildren) {
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const isWideWeb = width > 480 && !pathname.startsWith('/lessons/video-landscape/');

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
        }}
      >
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
  const uid = useAuthStore((s) => s.user?.id);
  useEffect(() => {
    if (!uid || Platform.OS === 'web') return;
    void downloads(uid, true, () => useAuthStore.getState().user?.id).catch(() =>
      console.warn('offline_sync_failed'),
    );
  }, [uid]);
  const offlineId = useAuthStore((s) => s.offlineId);
  const restoreError = useAuthStore((s) => s.restoreError);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    let cleanup: (() => void) | undefined;
    void import('expo-notifications')
      .then((n) => {
        if (!active) return;
        const listener = n.addNotificationResponseReceivedListener((response) => {
          if (
            response.notification.request.content.data?.path === '/notifications' &&
            useAuthStore.getState().user
          )
            router.push('/(shared)/notifications');
        });
        cleanup = () => listener.remove();
      })
      .catch(() => console.warn('notification_listener_unavailable'));
    return () => {
      active = false;
      cleanup?.();
    };
  }, []);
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
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        {restoreError ? (
          <SafeAreaView
            edges={['bottom', 'left', 'right']}
            className="flex-1 justify-center bg-background px-5 pb-3"
          >
            {offlineId && <Offline cachedId={offlineId} />}
            <Button label="Không thể kết nối · Thử lại" onPress={() => void hydrate()} />
          </SafeAreaView>
        ) : Platform.OS === 'web' ? (
          <WebResponsiveShell>{children}</WebResponsiveShell>
        ) : (
          <View className="flex-1 bg-background">
            {children}
            <ToastHost />
          </View>
        )}
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
