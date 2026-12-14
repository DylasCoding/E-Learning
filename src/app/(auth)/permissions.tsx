import { router } from 'expo-router';
import { Bell, Camera, Image as ImageIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, Card, ConfirmModal } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth/components/SetupStepHeader';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F007 (Quyền thông báo · 4/5) & F008 (Quyền máy ảnh và thư viện · 5/5)
 */
export default function PermissionsScreen() {
  const [subStep, setSubStep] = useState<'notification' | 'media'>('notification');
  const [promptVisible, setPromptVisible] = useState(false);

  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showToast = useToastStore((s) => s.show);

  const isNotification = subStep === 'notification';

  const proceedNext = () => {
    if (isNotification) {
      setSubStep('media');
    } else {
      router.push(ROUTES.AUTH.GUIDE);
    }
  };

  const handleAllowConfirm = () => {
    setPromptVisible(false);
    if (isNotification) {
      updateOnboardingDraft({ notificationsAllowed: true });
      showToast('Đã bật thông báo nhắc lịch học', 'success');
    } else {
      updateOnboardingDraft({ cameraAllowed: true, libraryAllowed: true });
      showToast('Đã cấp quyền máy ảnh và thư viện', 'success');
    }
    proceedNext();
  };

  return (
    <ScreenContainer className="bg-background">
      <SetupStepHeader
        step={isNotification ? 4 : 5}
        totalSteps={5}
        onBack={() => {
          if (!isNotification) {
            setSubStep('notification');
          } else if (router.canGoBack()) {
            router.back();
          }
        }}
      />

      <View className="flex-1 justify-between px-5 pb-5 pt-4">
        <View className="gap-6">
          <View className="gap-1.5">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              {isNotification ? 'Nhắc bạn đúng lúc' : 'Máy ảnh & Thư viện'}
            </Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              {isNotification
                ? 'Tập trung học tập, Nét Học giúp bạn nhớ lịch.'
                : 'Hỗ trợ quét mã QR tham gia lớp và chụp ảnh nộp bài tập nhanh chóng.'}
            </Text>
          </View>

          <View className="items-center rounded-[24px] bg-primary-soft/60 px-5 py-7">
            <View className="mb-5 h-16 w-16 items-center justify-center rounded-2xl bg-primary">
              {isNotification ? (
                <Bell size={30} color={NetHocColors.white} />
              ) : (
                <Camera size={30} color={NetHocColors.white} />
              )}
            </View>

            {isNotification ? (
              <Card className="w-full gap-1.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[11px] font-bold text-primary">LỚP HỌC NÉT HỌC</Text>
                  <Text className="text-[11px] text-ink-secondary">Hôm nay · 20:00</Text>
                </View>
                <Text className="text-[15px] font-bold text-ink-primary">
                  Không bỏ lỡ điều quan trọng
                </Text>
                <Text className="text-[13px] leading-[19px] text-ink-secondary">
                  Nhận nhắc nhở hạn nộp bài và cập nhật từ giảng viên của bạn.
                </Text>
              </Card>
            ) : (
              <View className="w-full gap-2.5">
                <Card className="flex-row items-center gap-3 p-3.5">
                  <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-primary-soft">
                    <Camera size={20} color={NetHocColors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[14px] font-semibold text-ink-primary">Máy ảnh</Text>
                    <Text className="text-[12px] text-ink-secondary">
                      Quét QR vào lớp & chụp bài tự luận nhiều trang
                    </Text>
                  </View>
                </Card>

                <Card className="flex-row items-center gap-3 p-3.5">
                  <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-success-soft">
                    <ImageIcon size={20} color={NetHocColors.success} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[14px] font-semibold text-ink-primary">Thư viện ảnh</Text>
                    <Text className="text-[12px] text-ink-secondary">
                      Đính kèm hình ảnh, tài liệu và ảnh đại diện
                    </Text>
                  </View>
                </Card>
              </View>
            )}
          </View>
        </View>

        <View className="gap-2.5">
          <Button label="Cho phép" onPress={() => setPromptVisible(true)} />
          <Button label="Để sau" variant="ghost" size="md" onPress={proceedNext} />
          <Text className="text-center text-[12px] text-ink-secondary">
            {isNotification
              ? 'Bạn có thể bật thông báo sau trong Cài đặt.'
              : 'Bạn có thể thay đổi quyền truy cập bất kỳ lúc nào.'}
          </Text>
        </View>
      </View>

      <ConfirmModal
        visible={promptVisible}
        title={
          isNotification
            ? '“Nét Học” muốn gửi thông báo cho bạn'
            : '“Nét Học” muốn truy cập Máy ảnh & Thư viện'
        }
        description={
          isNotification
            ? 'Thông báo có thể bao gồm nhắc lịch buổi học, hạn nộp bài tập và điểm số mới.'
            : 'Dùng để quét mã QR lớp học và đính kèm hình ảnh bài làm.'
        }
        confirmLabel="Cho phép"
        cancelLabel="Từ chối"
        onConfirm={handleAllowConfirm}
        onCancel={() => {
          setPromptVisible(false);
          proceedNext();
        }}
      />
    </ScreenContainer>
  );
}
