import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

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
  return APP_CONFIG.useMockApi ? <DemoVerify /> : <Verify />;
}
function DemoVerify() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const [bannerVisible, setBannerVisible] = useState(true);
  const showPreset = useToastStore((s) => s.showPreset);

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-4 pt-2">
        <View className="gap-6">
          <AuthTopBar rightLabel="Xác thực tài khoản" />

          {/* Soft blue centered envelope hero matching Figma FA02b */}
          <View className="h-[190px] items-center justify-center gap-3.5 rounded-[20px] bg-primary-soft px-6">
            <View className="h-[68px] w-[68px] items-center justify-center rounded-full bg-primary">
              <Mail size={30} color={NetHocColors.white} />
            </View>
            <Text className="text-[14px] font-bold text-primary">
              {email || 'anhnm.23itb@vku.udn.vn'}
            </Text>
          </View>

          <View className="gap-2">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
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
                <Text className="text-[14px] font-semibold text-success">Email đã được gửi</Text>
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
          <Button
            label="Mở ứng dụng email"
            onPress={() => router.replace(ROUTES.AUTH.ROLE)}
          />
          <Button
            label="Gửi lại email"
            variant="ghost"
            size="md"
            onPress={() => {
              setBannerVisible(true);
              showPreset('resend');
            }}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
