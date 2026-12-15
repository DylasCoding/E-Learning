import * as Linking from 'expo-linking';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/services/api';
import { errorMessage } from '@/services/api/query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { AuthTopBar, Verify } from '@/features/auth';
import { useToastStore } from '@/store';

/**
 * FA02b — Đăng ký — Xác thực email (khớp Figma node 759:25624)
 */
export default function VerifyEmailScreen() {
  const { token, email } = useLocalSearchParams<{ token?: string; email?: string }>();
  return !APP_CONFIG.useMockApi && (token || !email) ? <Verify /> : <Inbox email={email} />;
}
function Inbox({ email }: { email?: string }) {
  const show = useToastStore((s) => s.show);
  const resend = useMutation({
    mutationFn: () => apiClient.post('/auth/resend', { email }),
    onSuccess: () => setBannerVisible(true),
  });
  const [bannerVisible, setBannerVisible] = useState(true);
  const showPreset = useToastStore((s) => s.showPreset);

  return (
    <ScreenContainer className="bg-background">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 40,
        }}
      >
        <View className="gap-6">
          <AuthTopBar rightLabel="Xác thực tài khoản" />

          {/* Soft blue centered envelope hero matching Figma FA02b */}
          <View className="h-[200px] items-center justify-center rounded-[16px] bg-primary-soft px-6">
            <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-primary">
              <Mail size={30} color={NetHocColors.white} />
            </View>
            <Text className="text-[14px] font-semibold text-primary">
              {email || 'anhnm.23itb@vku.udn.vn'}
            </Text>
          </View>

          <View className="gap-2">
            <Text className="text-[24px] leading-[30px] font-bold text-ink-primary">
              Kiểm tra hộp thư của bạn
            </Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              Chúng tôi đã gửi link xác thực tới email của bạn. Nhấn vào link đó để kích hoạt tài
              khoản.
            </Text>
          </View>

          {/* Inline NetHocToast success card matching Figma */}
          {bannerVisible ? (
            <View className="flex-row items-start gap-3 rounded-[12px] border border-border bg-surface p-4">
              <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-success-soft">
                <Image
                  source={require('@/assets/figma/icon-check-success.svg')}
                  style={{ width: 24, height: 24 }}
                  contentFit="contain"
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[14px] font-semibold text-success">
                  {resend.isSuccess ? 'Đã tiếp nhận yêu cầu' : 'Email đã được gửi'}
                </Text>
                <Text className="text-[13px] leading-[19px] text-ink-secondary">
                  Kiểm tra cả thư mục spam nếu không thấy email.
                </Text>
              </View>
              <Pressable onPress={() => setBannerVisible(false)} hitSlop={8}>
                <Image
                  source={require('@/assets/figma/icon-close-blue.svg')}
                  style={{ width: 16, height: 16 }}
                  contentFit="contain"
                />
              </Pressable>
            </View>
          ) : null}
        </View>

        <View className="gap-2">
          {resend.error && (
            <Text accessibilityRole="alert" className="text-danger">
              {errorMessage(resend.error)}
            </Text>
          )}
          <Button
            label="Mở ứng dụng email"
            onPress={() =>
              APP_CONFIG.useMockApi
                ? router.replace(ROUTES.AUTH.ROLE)
                : void Linking.openURL('mailto:').catch(() =>
                    show('Không mở được ứng dụng email. Hãy kiểm tra hộp thư của bạn.', 'info'),
                  )
            }
          />
          <Button
            label="Gửi lại email"
            loading={resend.isPending}
            variant="ghost"
            size="md"
            onPress={() => {
              if (!APP_CONFIG.useMockApi) {
                resend.mutate();
                return;
              }
              setBannerVisible(true);
              showPreset('resend');
            }}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
