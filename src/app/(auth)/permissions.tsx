import { APP_CONFIG } from '@/constants/config';
import { Redirect , router } from 'expo-router';
import { Bell, PlaySquare } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import * as Picker from 'expo-image-picker';
import { errorMessage } from '@/services/api/query';
import { registerDeviceNotifications } from '@/features/profile/Settings';

import { ScreenContainer } from '@/components/layout';
import { Button, ConfirmModal } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F007 (Nhắc bạn đúng lúc · 4/5) & F008 (Ảnh, QR & tệp · 5/5) khớp Figma nodes 759:25918 & 759:25558
 */
export default function PermissionsScreen(){
  const demo = APP_CONFIG.useMockApi;
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser);
  const [busy, setBusy] = useState(false);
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

  if (!demo && !hydrated) return null;
  if (!demo && !user) return <Redirect href={ROUTES.AUTH.LOGIN} />;
  const handleAllowConfirm = async () => {
    setPromptVisible(false);
    if (busy) return;
    if (!demo) {
      if (!user) return;
      setBusy(true);
      try {
        if (isNotification) {
          await registerDeviceNotifications(user.id);
          if (useAuthStore.getState().user?.id !== user.id) return;
          await updateCurrentUser({ push: true });
        } else if (Platform.OS !== 'web') {
          const camera = await Picker.requestCameraPermissionsAsync();
          const library = await Picker.requestMediaLibraryPermissionsAsync();
          updateOnboardingDraft({ cameraAllowed: camera.granted, libraryAllowed: library.granted });
          if (!camera.granted || !library.granted)
            showToast('Bạn có thể cấp lại quyền trong cài đặt thiết bị.', 'info');
        } else {
          showToast('Chọn tệp từ thiết bị khi bạn cần đính kèm.', 'info');
        }
      } catch (e) {
        showToast(errorMessage(e), 'info');
      } finally {
        setBusy(false);
        proceedNext();
      }
      return;
    }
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
    <ScreenContainer bottomSafeArea className="bg-background">
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between',
        paddingHorizontal: 20, paddingTop: 8, paddingBottom: Platform.OS === 'web' ? 44 : 12 }}>
        <View className="gap-5">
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

          <View className="gap-[8px]">
            <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
              {isNotification ? 'Nhắc bạn đúng lúc' : 'Ảnh, QR & tệp'}
            </Text>
            <Text style={isNotification ? undefined : { maxWidth: 330 }} className="text-[14px] leading-[21px] text-ink-secondary">
              {isNotification
                ? 'Tập trung học tập, Nét Học giúp bạn nhớ lịch.'
                : 'Chụp bài làm hoặc đính kèm tệp để nộp bài thuận tiện.'}
            </Text>
          </View>

          {/* Soft blue illustration card matching Figma F007 / F008 */}
          <View className="h-[176px] rounded-[16px] bg-primary-soft px-[36px] py-[24px]">
            <View className="h-[128px] gap-[12px] rounded-[12px] bg-surface p-[20px]">
              <Text className="text-[10px] font-semibold leading-[12px] text-ink-secondary">
                LỚP HỌC NET HOC
              </Text>
              <Text className="text-[24px] font-bold leading-[26px] text-primary">
                {isNotification ? 'Hôm nay · 20:00' : 'Ảnh + QR + Tệp'}
              </Text>
              <View className="h-[6px] w-[78%] rounded-full bg-[#dbeafe]" />
            </View>
          </View>

          {/* White permission card with CTA inside (matching Figma F007 & F008) */}
          <View className="gap-[12px] rounded-[16px] border border-border bg-surface p-[19px]">
            <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
              {isNotification ? (
                <Bell size={22} color={NetHocColors.primary} />
              ) : (
                <PlaySquare size={22} color={NetHocColors.primary} />
              )}
            </View>

            <View className="gap-[12px]">
              <Text className="text-[18px] leading-[26px] font-bold text-ink-primary">
                {isNotification ? 'Không bỏ lỡ điều quan trọng' : 'Máy ảnh & thư viện'}
              </Text>
              <Text className="text-[14px] leading-[21px] text-ink-secondary">
                {isNotification
                  ? 'Nhận nhắc nhở hạn nộp bài và cập nhật từ giảng viên của bạn.'
                  : 'Chụp bài làm, quét mã QR lớp học và đính kèm tệp từ thư viện của bạn.'}
              </Text>
            </View>

            <Button label="Cho phép" loading={busy} onPress={() => setPromptVisible(true)} />
          </View>
        </View>

        <View className="gap-[8px] pt-[12px]">
          <Button label="Để sau" variant="outline" textClassName="font-normal" disabled={busy} onPress={proceedNext} />
          <Text className="text-center text-[12px] leading-[18px] text-ink-secondary">
            {isNotification
              ? 'Bạn có thể bật thông báo sau trong Cài đặt.'
              : 'Chỉ hỏi quyền máy ảnh hoặc thư viện khi bạn dùng.'}
          </Text>
        </View>
      </ScrollView>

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
        onConfirm={() => void handleAllowConfirm()}
        onCancel={() => {
          setPromptVisible(false);
          proceedNext();
        }}
      />
    </ScreenContainer>
  );
}
