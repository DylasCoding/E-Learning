import { APP_CONFIG } from '@/constants/config';
import { Redirect , router } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { AuthTopBar } from '@/features/auth';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

const STUDENT_STEPS = [
  {
    highlightTab: 1,
    title: 'Lớp học của bạn ở đây',
    description: 'Mở tab Lớp học để xem lớp đã tham gia và bài tập được giao.',
  },
  {
    highlightTab: 2,
    title: 'Bài tập & Kiểm tra nhanh',
    description: 'Chạm nút ở giữa để xem bài sắp đến hạn, nộp tự luận và làm trắc nghiệm.',
  },
  {
    highlightTab: 3,
    title: 'Tin nhắn & Hỏi đáp cùng lớp',
    description: 'Trao đổi trực tiếp với giảng viên và bạn học bất cứ khi nào cần hỗ trợ.',
  },
] as const;

const LECTURER_STEPS = [
  {
    highlightTab: 1,
    title: 'Quản lý lớp học của bạn',
    description: 'Tạo lớp mới, điểm danh nhanh, đăng bài giảng và chia sẻ mã mời lớp.',
  },
  {
    highlightTab: 2,
    title: 'Hàng đợi chấm bài tập trung',
    description: 'Chạm nút giữa để giao bài tập, chấm tự luận và trả điểm cho cả lớp.',
  },
  {
    highlightTab: 3,
    title: 'Kết nối và theo dõi sinh viên',
    description: 'Phản hồi tin nhắn, hỏi đáp bài học và xem báo cáo sinh viên cần quan tâm.',
  },
] as const;

/**
 * F009 (Hướng dẫn sinh viên) & F010 (Hướng dẫn giảng viên) khớp Figma node 759:26051
 */
export default function QuickGuideScreen(){
  const demo = APP_CONFIG.useMockApi;
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const role = useAuthStore((s) => (demo ? s.onboardingDraft.role : undefined) ?? s.user?.role ?? 'student');
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = role === 'lecturer';
  const steps = isLecturer ? LECTURER_STEPS : STUDENT_STEPS;
  const current = steps[step];
  const isLast = step === steps.length - 1;

  const previewTabs = [
    { label: 'Trang chủ', icon: require('@/assets/figma/tab-home-inactive.svg'), activeIcon: require('@/assets/figma/tab-home-active.svg') },
    { label: 'Lớp học', icon: require('@/assets/figma/tab-class-inactive.svg'), activeIcon: require('@/assets/figma/tab-class-active.svg') },
    { label: isLecturer ? 'Chấm bài' : 'Bài tập', icon: require('@/assets/figma/tab-pencil-blue.svg'), activeIcon: require('@/assets/figma/tab-pencil-blue.svg'), center: true },
    { label: 'Tin nhắn', icon: require('@/assets/figma/tab-message-inactive.svg'), activeIcon: require('@/assets/figma/tab-message-inactive.svg') },
    { label: isLecturer ? 'Tài khoản' : 'Cá nhân', icon: require('@/assets/figma/tab-profile-inactive.svg'), activeIcon: require('@/assets/figma/tab-profile-inactive.svg') },
  ];

  if (!demo && !hydrated) return null;
  if (!demo && !user) return <Redirect href={ROUTES.AUTH.LOGIN} />;
  if (!demo && !user?.schoolId && !user?.schoolRequest) return <Redirect href={ROUTES.AUTH.SCHOOL} />;
  const finishGuide = async () => {
    setSaving(true);
    try {
      if (demo) await completeOnboarding();
      showToast('Thiết lập hoàn tất! Chào mừng đến với Nét Học.', 'success');
      router.replace(isLecturer ? ROUTES.LECTURER_TABS.HOME : ROUTES.STUDENT_TABS.HOME);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-4 pt-2">
        <View className="gap-5">
          <AuthTopBar rightLabel="Làm quen Nét Học" />

          <View className="gap-1.5">
            <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
              Sẵn sàng vào lớp!
            </Text>
            <Text className="text-[14px] text-ink-secondary">
              Ba bước nhỏ để bắt đầu {isLecturer ? 'giảng dạy' : 'học tập'} thật dễ dàng.
            </Text>
          </View>

          {/* Preview assignment card matching Figma F009 */}
          <View className="gap-1.5 rounded-[18px] border border-border bg-surface p-5">
            <Text className="text-[11px] font-bold tracking-[0.5px] text-primary">
              {isLecturer ? 'HÀNG ĐỢI CHẤM BÀI · UX/UI' : 'SẮP ĐẾN HẠN · UX/UI'}
            </Text>
            <Text className="text-[18px] font-bold text-ink-primary">
              {isLecturer ? '20 bài tự luận chờ chấm' : 'Wireframe màn hình đăng nhập'}
            </Text>
            <Text className="text-[13px] text-ink-secondary">
              {isLecturer
                ? 'Lớp Thiết kế UI/UX căn bản · Hạn hôm nay'
                : 'Hạn nộp: Hôm nay, 20:00 · Chưa nộp'}
            </Text>
          </View>

          <Button
            label={isLecturer ? 'Tạo lớp học' : 'Tham gia lớp'}
            variant="outline"
            onPress={() => void finishGuide()}
          />

          {/* Soft blue callout tooltip + Bottom Tab Bar preview matching Figma F009 */}
          <View className="mt-2 gap-3">
            <View className="gap-3 rounded-[18px] bg-primary-soft p-5">
              <Text className="text-[18px] font-bold text-ink-primary">{current.title}</Text>
              <Text className="text-[14px] leading-[21px] text-ink-secondary">
                {current.description}
              </Text>
              <View className="flex-row items-center justify-between pt-1">
                <Text className="text-[13px] font-medium text-ink-secondary">
                  {step + 1} / {steps.length}
                </Text>
                <Pressable
                  disabled={saving}
                  onPress={() => {
                    if (isLast) {
                      void finishGuide();
                    } else {
                      setStep((prev) => prev + 1);
                    }
                  }}
                  className="rounded-[12px] bg-primary px-8 py-2.5 active:bg-primary-dark">
                  <Text className="text-[14px] font-semibold text-white">
                    {isLast ? 'Xong' : 'Tiếp'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Miniature 5-tab bar preview matching Figma */}
            <View className="flex-row items-end justify-between rounded-[16px] border border-border bg-surface px-2 pb-3 pt-2">
              {previewTabs.map((t, idx) => {
                const highlighted = idx === current.highlightTab;
                return (
                  <View key={t.label} className="flex-1 items-center gap-1">
                    {t.center ? (
                      <View
                        className={cn(
                          '-mt-4 h-11 w-11 items-center justify-center rounded-full border bg-surface',
                          highlighted ? 'border-primary' : 'border-slate-100'
                        )}
                        style={{
                          shadowColor: '#0f172a',
                          shadowOpacity: 0.1,
                          shadowRadius: 8,
                          shadowOffset: { width: 0, height: 2 },
                          elevation: 3,
                        }}>
                        <Image
                          source={t.icon}
                          style={{ width: 20, height: 20 }}
                          contentFit="contain"
                        />
                      </View>
                    ) : (
                      <Image
                        source={highlighted ? t.activeIcon : t.icon}
                        style={{ width: 22, height: 22 }}
                        contentFit="contain"
                      />
                    )}
                    <Text
                      className={cn(
                        'text-[10px] font-semibold',
                        highlighted ? 'text-primary' : 'text-ink-secondary'
                      )}
                      numberOfLines={1}>
                      {t.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        <View className="items-center gap-1.5 pt-2">
          <Pressable onPress={() => void finishGuide()} className="py-1.5">
            <Text className="text-[14px] font-semibold text-primary">Bỏ qua</Text>
          </Pressable>
          <Text className="text-[12px] text-ink-secondary">
            Hướng dẫn nhanh · {isLecturer ? 'Giảng viên' : 'Sinh viên'} · {step + 1} /{' '}
            {steps.length}
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}
