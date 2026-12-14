import { router } from 'expo-router';
import { Bell, BookOpen, CheckCircle2, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, BrandHeader, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useAuthStore } from '@/store';

const INTRO_SLIDES = [
  {
    id: 'f002',
    badge: 'Chào mừng bạn',
    cardTag: 'LỚP HỌC NÉT HỌC',
    cardTitle: 'Thiết kế UX/UI',
    cardSubtitle: 'Cùng nhau học tốt · 42 thành viên',
    title: 'Lớp học trong túi',
    description:
      'Kết nối với giảng viên và bạn bè. Bài tập, lớp học và thông báo luôn ở bên bạn.',
    icon: Users,
  },
  {
    id: 'f003',
    badge: 'Học chủ động',
    cardTag: 'BÀI GIẢNG & BÀI TẬP',
    cardTitle: 'Bài 02 · Component & Variants',
    cardSubtitle: 'Video HD · Ghi chú theo mốc thời gian · Tải offline',
    title: 'Học tập linh hoạt mọi nơi',
    description:
      'Xem bài giảng video, đọc tài liệu PDF, làm bài kiểm tra và ghi chú ngay trên điện thoại.',
    icon: BookOpen,
  },
  {
    id: 'f004',
    badge: 'Nhắc lịch thông minh',
    cardTag: 'TIẾN ĐỘ & ĐIỂM SỐ',
    cardTitle: 'Hoàn thành 38 / 60 phút hôm nay',
    cardSubtitle: 'Nhắc hạn nộp bài · Theo dõi điểm số & chuyên cần',
    title: 'Tiến bộ rõ ràng mỗi ngày',
    description:
      'Không bỏ lỡ hạn nộp bài hay buổi học quan trọng với hệ thống thông báo và báo cáo trực quan.',
    icon: Bell,
  },
] as const;

/**
 * F002, F003, F004 — Chuỗi 3 màn hình Giới thiệu
 */
export default function IntroScreen() {
  const [step, setStep] = useState(0);
  const markIntroSeen = useAuthStore((s) => s.markIntroSeen);

  const slide = INTRO_SLIDES[step];
  const IconComp = slide.icon;
  const isLast = step === INTRO_SLIDES.length - 1;

  const finishIntro = async () => {
    await markIntroSeen();
    router.replace(ROUTES.AUTH.LOGIN);
  };

  const handleNext = () => {
    if (isLast) {
      void finishIntro();
      return;
    }
    setStep((prev) => prev + 1);
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-5 pt-2">
        <View className="gap-6">
          <View className="flex-row items-center justify-between">
            <BrandHeader />
            <Badge label={slide.badge} tone="primary" />
          </View>

          <View className="mt-2 items-center rounded-[24px] bg-primary-soft/60 px-5 py-8">
            <View className="mb-5 h-16 w-16 items-center justify-center rounded-2xl bg-primary">
              <IconComp size={30} color={NetHocColors.white} />
            </View>

            <Card className="w-full gap-2">
              <Text className="text-[11px] font-bold tracking-[0.6px] text-primary">
                {slide.cardTag}
              </Text>
              <Text className="text-[16px] font-bold text-ink-primary">{slide.cardTitle}</Text>
              <View className="flex-row items-center gap-1.5">
                <CheckCircle2 size={14} color={NetHocColors.success} />
                <Text className="flex-1 text-[12px] text-ink-secondary">{slide.cardSubtitle}</Text>
              </View>
            </Card>
          </View>

          <View className="items-center gap-2 px-2">
            <Text className="text-center text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              {slide.title}
            </Text>
            <Text className="text-center text-[14px] leading-[22px] text-ink-secondary">
              {slide.description}
            </Text>
          </View>
        </View>

        <View className="gap-4">
          <View className="flex-row items-center justify-center gap-2">
            {INTRO_SLIDES.map((item, idx) => (
              <Pressable
                key={item.id}
                onPress={() => setStep(idx)}
                className={
                  idx === step
                    ? 'h-2 w-7 rounded-full bg-primary'
                    : 'h-2 w-2 rounded-full bg-border'
                }
              />
            ))}
          </View>

          <View className="gap-2">
            <Button label={isLast ? 'Bắt đầu' : 'Tiếp'} onPress={handleNext} />
            {!isLast ? (
              <Button label="Bỏ qua" variant="ghost" size="md" onPress={() => void finishIntro()} />
            ) : null}
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}
