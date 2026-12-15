import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store';

/**
 * F001 — Màn hình khởi động (exact match to Figma node 759:26241)
 */
export default function SplashScreenView() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const hasSeenIntro = useAuthStore((s) => s.hasSeenIntro);
  const hasCompletedOnboarding = useAuthStore((s) => s.hasCompletedOnboarding);

  const [progress] = useState(() => new Animated.Value(0.25));

  const needsSetup = !APP_CONFIG.useMockApi && user && !user.schoolId && !user.schoolRequest;
  const navigateNext = () => {
    if (needsSetup) return router.replace(ROUTES.AUTH.ROLE);
    if (user && hasCompletedOnboarding) {
      router.replace(
        user.role === 'lecturer' ? ROUTES.LECTURER_TABS.HOME : ROUTES.STUDENT_TABS.HOME
      );
      return;
    }
    if (hasSeenIntro) {
      router.replace(ROUTES.AUTH.LOGIN);
      return;
    }
    router.replace(ROUTES.AUTH.INTRO);
  };

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 1400,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      if (needsSetup) {
        router.replace(ROUTES.AUTH.ROLE);
      } else if (user && hasCompletedOnboarding) {
        router.replace(
          user.role === 'lecturer' ? ROUTES.LECTURER_TABS.HOME : ROUTES.STUDENT_TABS.HOME
        );
      } else if (hasSeenIntro) {
        router.replace(ROUTES.AUTH.LOGIN);
      } else {
        router.replace(ROUTES.AUTH.INTRO);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [hydrated, user, hasSeenIntro, hasCompletedOnboarding, needsSetup]);

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [70, 280],
  });

  return (
    <Pressable onPress={navigateNext} className="flex-1 bg-primary">
      <SafeAreaView className="flex-1">
        <View className="flex-1 items-center justify-between px-5 pb-11 pt-[52px]">
        <View className="w-full items-center pt-[112px]">
          <View className="flex-row items-center gap-[10px]">
            <View className="h-16 w-16 items-center justify-center rounded-[12px] bg-surface">
              <Image
                source={require('@/assets/figma/brand-book-blue.svg')}
                style={{ width: 36, height: 36 }}
                contentFit="contain"
              />
            </View>
            <Text className="text-[36px] font-bold tracking-[-0.8px] text-white">Nét Học</Text>
          </View>
          <Text className="mt-7 text-center text-[16px] font-bold text-white">
            Mỗi ngày học, một bước tiến.
          </Text>
        </View>

        <View className="h-2 w-[280px] overflow-hidden rounded-[20px]">
          <Animated.View
            style={{ width: barWidth, height: 8 }}
            className="relative overflow-hidden rounded-[20px]">
            <Image
              source={require('@/assets/figma/splash-bar.png')}
              style={{ width: 280, height: 8 }}
              contentFit="cover"
            />
            <View className="absolute right-0 top-0 h-2 w-2 rounded-full bg-white" />
          </Animated.View>
        </View>

        <Text className="text-center text-[12px] text-white">
          Nét Học - Kết nối lớp học, nuôi dưỡng tương lai
        </Text>
        </View>
      </SafeAreaView>
    </Pressable>
  );
}
