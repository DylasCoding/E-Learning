import { router } from 'expo-router';
import { CheckCircle2, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { authService } from '@/features/auth';
import { useToastStore } from '@/store';

/**
 * FA03 — Quên mật khẩu — Nhập email
 */
export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('anhnm.23itb@vku.udn.vn');
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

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
      setSent(true);
      showToast('Đã gửi liên kết đặt lại mật khẩu vào email', 'success');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Quên mật khẩu" />

      <View className="flex-1 justify-between px-5 pb-5 pt-6">
        {sent ? (
          <View className="gap-4">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-success-soft">
              <CheckCircle2 size={28} color={NetHocColors.success} />
            </View>
            <Text className="text-[22px] font-bold text-ink-primary">Đã gửi hướng dẫn</Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              Vui lòng kiểm tra hộp thư{' '}
              <Text className="font-semibold text-ink-primary">{email}</Text> và làm theo hướng
              dẫn để tạo mật khẩu mới.
            </Text>
          </View>
        ) : (
          <View className="gap-5">
            <View className="gap-2">
              <Text className="text-[24px] font-bold text-ink-primary">Khôi phục mật khẩu</Text>
              <Text className="text-[14px] leading-[21px] text-ink-secondary">
                Nhập email đã đăng ký với Nét Học để nhận liên kết đặt lại mật khẩu.
              </Text>
            </View>

            <TextField
              label="Email"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (error) setError(undefined);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="name@school.edu.vn"
              leftIcon={<Mail size={18} color={NetHocColors.textSecondary} />}
              errorText={error}
            />
          </View>
        )}

        <View className="gap-2">
          {sent ? (
            <Button
              label="Quay về đăng nhập"
              onPress={() => router.replace(ROUTES.AUTH.LOGIN)}
            />
          ) : (
            <Button
              label="Gửi liên kết khôi phục"
              loading={loading}
              onPress={() => void handleSubmit()}
            />
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
