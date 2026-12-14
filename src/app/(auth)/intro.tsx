import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { BrandHeader, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store';

const INTRO_SLIDES = [
  {
    id: 'f002',
    rightLabel: 'Chào mừng bạn',
    cardHeading: 'Thiết kế UX/UI',
    cardSubLabel: 'Cùng nhau học tốt',
    variant: 'card' as const,
    title: 'Lớp học trong túi',
    description:
      'Kết nối với giảng viên và bạn bè. Bài tập, lớp học và thông báo luôn ở bên bạn.',
  },
  {
    id: 'f003',
    rightLabel: 'Học tập dễ dàng',
    cardHeading: 'a² + b² = c²',
    cardSubLabel: 'Đã sẵn sàng nộp bài',
    variant: 'card' as const,
    title: 'Giao bài, nộp bài dễ dàng',
    description:
      'Giảng viên giao bài rõ ràng. Sinh viên chụp bài, đính kèm tệp và nộp ngay trong lớp.',
  },
  {
    id: 'f004',
    rightLabel: 'Từng bước tiến bộ',
    cardHeading: 'Mỗi ngày, tốt hơn',
    cardSubLabel: '',
    variant: 'chart' as const,
    title: 'Theo dõi điểm và tiến độ',
    description:
      'Xem điểm, nhận góp ý từ giảng viên và nhìn thấy sự tiến bộ của bạn qua từng bài học.',
  },
] as const;

/**
 * F002, F003, F004 — Chuỗi 3 màn hình Giới thiệu khớp thiết kế Figma
 */
export default function IntroScreen() {
  const [step, setStep] = useState(0);
  const markIntroSeen = useAuthStore((s) => s.markIntroSeen);

  const slide = INTRO_SLIDES[step];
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
      <View className="flex-1 justify-between px-5 pb-4 pt-2">
        <View className="gap-6">
          {/* Top bar: BrandHeader left + plain secondary text right */}
          <View className="flex-row items-center justify-between">
            <BrandHeader />
            <Text className="text-[13px] font-medium text-ink-secondary">{slide.rightLabel}</Text>
          </View>

          {/* Figma soft-blue illustration box */}
          <View className="rounded-[24px] bg-primary-soft p-6">
            <View className="min-h-[238px] justify-between rounded-[20px] bg-surface p-6">
              <View className="gap-1.5">
                <Text className="text-[11px] font-bold tracking-[0.5px] text-ink-secondary">
                  LỚP HỌC NET HOC
                </Text>
                <Text className="text-[24px] font-bold tracking-[-0.4px] text-primary">
                  {slide.cardHeading}
                </Text>
              </View>

              {slide.variant === 'card' ? (
                <View className="mt-4 gap-5">
                  <View className="gap-2.5">
                    <View className="h-[7px] w-full rounded-full bg-[#dbeafe]" />
                    <View className="h-[7px] w-4/5 rounded-full bg-[#e2e8f0]" />
                  </View>

                  <View className="flex-row items-center gap-4 pt-2">
                    <View className="h-[68px] w-[60px] gap-2 rounded-[12px] bg-[#dbeafe] p-3">
                      <View className="h-[4px] w-8 rounded-full bg-primary" />
                      <View className="h-[4px] w-6 rounded-full bg-[#7dd3fc]" />
                    </View>
                    <View className="flex-1 gap-2.5">
                      <Text className="text-[14px] font-bold text-primary">
                        {slide.cardSubLabel}
                      </Text>
                      <View className="h-[7px] w-full rounded-full bg-[#7dd3fc]" />
                    </View>
                  </View>
                </View>
              ) : (
                <View className="mt-5 flex-row items-end justify-between gap-3 pt-2">
                  <View className="h-[44px] flex-1 rounded-[8px] bg-[#7dd3fc]" />
                  <View className="h-[74px] flex-1 rounded-[8px] bg-[#7dd3fc]" />
                  <View className="h-[104px] flex-1 rounded-[8px] bg-[#7dd3fc]" />
                  <View className="h-[132px] flex-1 rounded-[8px] bg-primary" />
                </View>
              )}
            </View>
          </View>

          {/* Left-aligned title & description matching Figma */}
          <View className="gap-2.5">
            <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
              {slide.title}
            </Text>
            <Text className="text-[14px] leading-[22px] text-ink-secondary">
              {slide.description}
            </Text>
          </View>

          {/* Centered pagination dots */}
          <View className="flex-row items-center justify-center gap-2 pt-1">
            {INTRO_SLIDES.map((item, idx) => (
              <Pressable
                key={item.id}
                onPress={() => setStep(idx)}
                className={
                  idx === step
                    ? 'h-[8px] w-[30px] rounded-full bg-primary'
                    : 'h-[8px] w-[8px] rounded-full bg-border'
                }
              />
            ))}
          </View>
        </View>

        <View className="gap-2.5 pt-4">
          <Button label={isLast ? 'Bắt đầu' : 'Tiếp'} onPress={handleNext} />
          {isLast ? (
            <Text className="py-2 text-center text-[12px] text-ink-secondary">
              Cùng Nét Học tiến bộ mỗi ngày
            </Text>
          ) : (
            <Button label="Bỏ qua" variant="ghost" size="md" onPress={() => void finishIntro()} />
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
