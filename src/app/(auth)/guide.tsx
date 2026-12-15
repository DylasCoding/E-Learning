import { APP_CONFIG } from '@/constants/config';
import { Redirect, router } from 'expo-router';
import { TabItems } from '@/components/layout/NetHocTabBar';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { AuthTopBar } from '@/features/auth';
import { useAuthStore, useToastStore } from '@/store';

const STUDENT_STEPS = [
  ['Lớp học của bạn ở đây', 'Mở tab Lớp học để xem lớp đã tham gia và bài tập được giao.'],
  ['Nộp bài dễ dàng', 'Nhấn nút Nộp bài, chọn tệp hoặc chụp ảnh bài làm để gửi.'],
  [
    'Theo dõi tiến độ học tập',
    'Vào tab Cá nhân để xem tiến độ, điểm và thông tin hồ sơ của bạn. Hành trình học tập bắt đầu từ đây!',
  ],
];
const LECTURER_STEPS = [
  ['Tạo lớp học đầu tiên', 'Tạo lớp, rồi chia sẻ mã lớp để mời sinh viên tham gia.'],
  [
    'Giao bài cho sinh viên',
    'Giao bài tập với hạn nộp rõ ràng. Sinh viên nhận thông báo ngay lập tức.',
  ],
  ['Chấm bài và nhận xét', 'Xem bài nộp, thêm nhận xét và chấm điểm trực tiếp trong ứng dụng.'],
];

export default function QuickGuideScreen() {
  const demo = APP_CONFIG.useMockApi;
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const role = useAuthStore(
    (s) => (demo ? s.onboardingDraft.role : undefined) ?? s.user?.role ?? 'student',
  );
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = role === 'lecturer';
  const steps = isLecturer ? LECTURER_STEPS : STUDENT_STEPS;
  const current = steps[step];
  const isLast = step === steps.length - 1;

  if (!demo && !hydrated) return null;
  if (!demo && !user) return <Redirect href={ROUTES.AUTH.LOGIN} />;
  if (!demo && !user?.schoolId && !user?.schoolRequest)
    return <Redirect href={ROUTES.AUTH.SCHOOL} />;
  const tabs = isLecturer ? ROUTES.LECTURER_TABS : ROUTES.STUDENT_TABS;
  const finishGuide = async (target: string = tabs.HOME) => {
    setSaving(true);
    try {
      if (demo) await completeOnboarding();
      showToast('Thiết lập hoàn tất! Chào mừng đến với Nét Học.', 'success');
      router.replace(target as import('expo-router').Href);
    } finally {
      setSaving(false);
    }
  };

  const profile = step === 2;
  const next = () => (isLast ? void finishGuide() : setStep(step + 1));
  return (
    <ScreenContainer bottomSafeArea>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 44,
          justifyContent: 'space-between',
        }}
      >
        <View>
          <AuthTopBar
            rightLabel="Làm quen Nét Học"
            onBack={() =>
              step
                ? setStep(step - 1)
                : router.canGoBack()
                  ? router.back()
                  : router.replace(ROUTES.AUTH.PERMISSIONS)
            }
          />
          <Text className="mt-5 text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
            {isLecturer ? 'Lớp học bắt đầu từ bạn' : 'Sẵn sàng vào lớp!'}
          </Text>
          <Text className="mt-2 text-[14px] leading-[21px] text-ink-secondary">
            {isLecturer
              ? 'Tạo lớp, giao bài và chấm bài ở một nơi.'
              : 'Ba bước nhỏ để bắt đầu thật dễ dàng.'}
          </Text>
          {!isLecturer && (
            <>
              <View className="mt-5 gap-2 rounded-[16px] border border-border bg-surface p-[19px]">
                <Text className="text-[12px] font-semibold leading-[17px] text-primary">
                  {profile ? 'HỒ SƠ CÁ NHÂN' : step ? 'BÀI TẬP · UX/UI' : 'SẮP ĐẾN HẠN · UX/UI'}
                </Text>
                <Text className="text-[16px] font-semibold leading-[25px] text-ink-secondary">
                  {profile
                    ? [user?.fullName, user?.academicYear && 'Năm ' + user.academicYear]
                        .filter(Boolean)
                        .join(' · ')
                    : 'Wireframe màn hình đăng nhập'}
                </Text>
                <Text className="text-[12px] leading-[18px] text-ink-secondary">
                  {profile
                    ? [user?.school || user?.schoolRequest, user?.department]
                        .filter(Boolean)
                        .join(' · ')
                    : 'Hạn nộp: Hôm nay, 20:00 · Chưa nộp'}
                </Text>
                {step === 1 && (
                  <Button
                    label="Nộp bài ngay"
                    onPress={() => void finishGuide(ROUTES.STUDENT_TABS.ASSIGNMENTS)}
                  />
                )}
              </View>
              {step === 0 && (
                <Button
                  className="mt-5"
                  label="Tham gia lớp"
                  variant="outline"
                  onPress={() => void finishGuide(ROUTES.STUDENT_CLASS.JOIN)}
                />
              )}
            </>
          )}
          <View
            style={{
              marginTop: !isLecturer && step === 1 ? 16 : 48,
              maxWidth: isLecturer ? 350 : 320,
            }}
          >
            <View className="gap-2 rounded-[16px] bg-primary-soft p-4">
              <Text className="text-[16px] font-semibold leading-[22px] text-ink-primary">
                {current[0]}
              </Text>
              <Text className="text-[14px] leading-[20px] text-ink-secondary">{current[1]}</Text>
              <View className="flex-row items-center justify-between">
                <Text className="text-[12px] text-ink-secondary">
                  {step + 1} / {steps.length}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={saving}
                  onPress={next}
                  className="h-[34px] w-[104px] items-center justify-center rounded-xl bg-primary"
                >
                  <Text className="text-[11px] font-semibold text-white">
                    {isLast ? (isLecturer ? 'Bắt đầu' : 'Vào trang chủ') : 'Tiếp'}
                  </Text>
                </Pressable>
              </View>
            </View>
            <View className="-mt-2 ml-5 h-4 w-4 rotate-45 bg-primary-soft" />
          </View>
          {isLecturer && (
            <View className="mt-3.5 gap-5">
              {step === 0 && (
                <Button
                  label="Tạo lớp"
                  onPress={() => void finishGuide(ROUTES.LECTURER_CLASS.CREATE)}
                />
              )}
              {isLast ? (
                <Button
                  label="Xem bài nộp"
                  onPress={() => void finishGuide(ROUTES.LECTURER_TABS.GRADING)}
                />
              ) : (
                <Button
                  variant="outline"
                  label={step ? 'Giao bài ngay' : 'Giao bài'}
                  onPress={() => void finishGuide(ROUTES.LECTURER_ASSIGNMENTS.LIST)}
                />
              )}
            </View>
          )}
          {(step === 0 || (!isLecturer && profile)) && (
            <View className={isLecturer ? 'mt-5' : 'mt-3.5'}>
              <TabItems
                bottom={23}
                active={profile ? 4 : 1}
                items={[
                  { name: 'index', label: 'Trang chủ', navigate: () => void finishGuide() },
                  {
                    name: 'classes',
                    label: 'Lớp học',
                    navigate: () => void finishGuide(tabs.CLASSES),
                  },
                  {
                    name: isLecturer ? 'grading' : 'assignments',
                    label: isLecturer ? 'Chấm bài' : 'Bài tập',
                    navigate: () =>
                      void finishGuide(
                        isLecturer ? ROUTES.LECTURER_TABS.GRADING : ROUTES.STUDENT_TABS.ASSIGNMENTS,
                      ),
                  },
                  {
                    name: 'messages',
                    label: 'Tin nhắn',
                    navigate: () => void finishGuide(tabs.MESSAGES),
                  },
                  {
                    name: 'profile',
                    label: 'Cá nhân',
                    navigate: () => void finishGuide(tabs.PROFILE),
                  },
                ]}
              />
            </View>
          )}
        </View>
        <View className="items-center gap-4 pt-4">
          <Pressable onPress={() => void finishGuide()} className="py-1.5">
            <Text className="text-[14px] font-semibold text-primary">Bỏ qua</Text>
          </Pressable>
          <Text className="text-[12px] leading-[17px] text-ink-secondary">
            Hướng dẫn nhanh · {isLecturer ? 'Giảng viên' : 'Sinh viên'} · {step + 1} /{' '}
            {steps.length}
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
