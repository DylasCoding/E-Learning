import { router } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useAuthStore } from '@/store';

/**
 * F001 — Màn hình khởi động (Splash)
 */
export default function SplashScreenView() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const hasSeenIntro = useAuthStore((s) => s.hasSeenIntro);
  const hasCompletedOnboarding = useAuthStore((s) => s.hasCompletedOnboarding);

  const [progress] = useState(() => new Animated.Value(0.15));

  const navigateNext = () => {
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
      if (user && hasCompletedOnboarding) {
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
  }, [hydrated, user, hasSeenIntro, hasCompletedOnboarding]);

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['15%', '100%'],
  });

  return (
    <Pressable onPress={navigateNext} className="flex-1 bg-primary">
      <SafeAreaView className="flex-1 items-center justify-between px-5 pb-6 pt-8">
        <View className="w-full items-center pt-28">
          <View className="flex-row items-center gap-3">
            <View className="h-16 w-16 items-center justify-center rounded-[14px] bg-surface">
              <BookOpen size={34} color={NetHocColors.primary} strokeWidth={2.2} />
            </View>
            <Text className="text-[36px] font-bold tracking-[-0.8px] text-white">Nét Học</Text>
          </View>
          <Text className="mt-7 text-center text-[16px] font-bold text-white">
            Mỗi ngày học, một bước tiến.
          </Text>
        </View>

        <View className="w-[280px] overflow-hidden rounded-full bg-white/30">
          <Animated.View className="h-2 rounded-full bg-white" style={{ width: barWidth }} />
        </View>

        <Text className="text-center text-[12px] text-white/90">
          Nét Học - Kết nối lớp học, nuôi dưỡng tương lai
        </Text>
      </SafeAreaView>
    </Pressable>
  );
}
