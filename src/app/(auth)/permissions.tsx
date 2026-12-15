import { APP_CONFIG } from '@/constants/config';
import { Redirect, router } from 'expo-router';
import { Bell, PlaySquare } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import * as Picker from 'expo-image-picker';
import { errorMessage } from '@/services/api/query';
import { registerDeviceNotifications } from '@/features/profile/Settings';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F007 (Nhắc bạn đúng lúc · 4/5) & F008 (Ảnh, QR & tệp · 5/5) khớp Figma nodes 759:25918 & 759:25558
 */
export default function PermissionsScreen() {
  const demo = APP_CONFIG.useMockApi;
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser);
  const [busy, setBusy] = useState(false);
  const [subStep, setSubStep] = useState<'notification' | 'media'>('notification');
  const [prompt, setPrompt] = useState<'notification' | 'camera' | 'library' | null>(null);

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
  const decide = async (allow: boolean) => {
    if (!prompt || busy) return;
    const owner = user?.id;
    setBusy(true);
    try {
      if (allow && demo) {
        updateOnboardingDraft(
          prompt === 'notification'
            ? { notificationsAllowed: true }
            : prompt === 'camera'
              ? { cameraAllowed: true }
              : { libraryAllowed: true },
        );
      } else if (allow && owner) {
        if (prompt === 'notification') {
          await registerDeviceNotifications(owner);
          if (useAuthStore.getState().user?.id === owner) await updateCurrentUser({ push: true });
        } else if (Platform.OS !== 'web') {
          const permission =
            prompt === 'camera'
              ? await Picker.requestCameraPermissionsAsync()
              : await Picker.requestMediaLibraryPermissionsAsync();
          if (useAuthStore.getState().user?.id !== owner) return;
          updateOnboardingDraft(
            prompt === 'camera'
              ? { cameraAllowed: permission.granted }
              : { libraryAllowed: permission.granted },
          );
          if (!permission.granted)
            showToast('Bạn có thể cấp lại quyền trong cài đặt thiết bị.', 'info');
        } else if (prompt === 'library') {
          showToast('Chọn tệp từ thiết bị khi bạn cần đính kèm.', 'info');
        }
      }
    } catch (e) {
      showToast(errorMessage(e), 'info');
    } finally {
      setBusy(false);
      if (demo || useAuthStore.getState().user?.id === owner) {
        if (prompt === 'camera') setPrompt('library');
        else {
          setPrompt(null);
          proceedNext();
        }
      }
    }
  };
  const description =
    prompt === 'camera'
      ? 'Cấp quyền máy ảnh để chụp bài làm và quét mã QR lớp học.'
      : prompt === 'library'
        ? 'Cấp quyền thư viện để đính kèm tệp và ảnh từ thiết bị của bạn.'
        : isNotification
          ? 'Tập trung học tập, Nét Học giúp bạn nhớ lịch.'
          : 'Chụp bài làm hoặc đính kèm tệp để nộp bài thuận tiện.';

  return (
    <ScreenContainer bottomSafeArea className="bg-background">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'web' ? 44 : 12,
        }}
      >
        <View className="gap-5">
          <SetupStepHeader
            step={isNotification ? 4 : 5}
            totalSteps={5}
            onBack={() => {
              if (busy) return;
              if (prompt) {
                setPrompt(prompt === 'library' ? 'camera' : null);
                return;
              }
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
            <Text
              style={isNotification ? undefined : { maxWidth: 330 }}
              className="text-[14px] leading-[21px] text-ink-secondary"
            >
              {description}
            </Text>
          </View>
          {prompt ? (
            <View className="gap-4 rounded-[16px] border border-border bg-surface p-[19px]">
              <Text className="text-[18px] font-bold leading-[26px] text-ink-primary">
                {prompt === 'notification'
                  ? '"Nét Học" muốn gửi thông báo'
                  : prompt === 'camera'
                    ? '"Nét Học" muốn truy cập Máy ảnh'
                    : '"Nét Học" muốn truy cập Thư viện ảnh'}
              </Text>
              <Text className="text-[14px] leading-[21px] text-ink-secondary">
                {prompt === 'notification'
                  ? 'Thông báo có thể bao gồm cảnh báo, âm thanh và biểu tượng huy hiệu. Có thể cấu hình trong Cài đặt.'
                  : prompt === 'camera'
                    ? 'Cần quyền máy ảnh để chụp bài làm và quét mã QR tham gia lớp học.'
                    : 'Cần quyền thư viện để đính kèm ảnh và tệp khi nộp bài.'}
              </Text>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Button
                    variant="outline"
                    textClassName="font-normal"
                    label="Không cho phép"
                    disabled={busy}
                    onPress={() => void decide(false)}
                  />
                </View>
                <View className="flex-1">
                  <Button label="Cho phép" loading={busy} onPress={() => void decide(true)} />
                </View>
              </View>
            </View>
          ) : (
            <>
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

                <Button
                  label="Cho phép"
                  loading={busy}
                  onPress={() => setPrompt(isNotification ? 'notification' : 'camera')}
                />
              </View>
            </>
          )}
        </View>

        {!prompt && (
          <View className="gap-[8px] pt-[12px]">
            <Button
              label="Để sau"
              variant="outline"
              textClassName="font-normal"
              disabled={busy}
              onPress={proceedNext}
            />
            <Text className="text-center text-[12px] leading-[18px] text-ink-secondary">
              {isNotification
                ? 'Bạn có thể bật thông báo sau trong Cài đặt.'
                : 'Chỉ hỏi quyền máy ảnh hoặc thư viện khi bạn dùng.'}
            </Text>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
