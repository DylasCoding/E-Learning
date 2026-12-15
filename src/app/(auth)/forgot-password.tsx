import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { AuthTopBar, authService } from '@/features/auth';
import { useToastStore } from '@/store';

/**
 * FA03 — Quên mật khẩu — Nhập email (khớp Figma node 759:25646)
 */
export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const showToast = useToastStore((s) => s.show);

  const handleSubmit = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setError(undefined);
    setLoading(true);
    try {
      await authService.requestPasswordReset(email.trim());
      showToast('Nếu email hợp lệ, hãy kiểm tra hộp thư.', 'success');
      router.replace(ROUTES.AUTH.LOGIN);
    } catch {
      setError('Không thể gửi yêu cầu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-10 pt-2">
        <View className="gap-6">
          <AuthTopBar rightLabel="Khôi phục tài khoản" />

          <View className="gap-2">
            <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
              Quên mật khẩu?
            </Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              Nhập email đã đăng ký. Chúng tôi sẽ gửi link đặt lại mật khẩu cho bạn.
            </Text>
          </View>

          <TextField
            label="Email đã đăng ký"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (error) setError(undefined);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder=""
            leftIcon={
              <Image
                source={require('@/assets/figma/icon-mail-blue.svg')}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            }
            errorText={error}
          />

          <View className="rounded-[12px] bg-primary-soft p-4">
            <Text className="text-[13px] leading-[20px] text-primary">
              Nếu email tồn tại, bạn sẽ nhận được link đặt lại trong vòng vài phút.
            </Text>
          </View>
        </View>

        <View className="gap-2">
          <Button
            label="Gửi link đặt lại"
            loading={loading}
            onPress={() => void handleSubmit()}
          />
          <Button
            label="Quay lại đăng nhập"
            variant="ghost"
            size="md"
            onPress={() => router.replace(ROUTES.AUTH.LOGIN)}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
