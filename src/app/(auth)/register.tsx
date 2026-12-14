import { router } from 'expo-router';
import { Mail, User } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { authService } from '@/features/auth';
import { HttpClientError } from '@/services/api';
import { useAuthStore, useToastStore } from '@/store';

/**
 * FA02, FA02c, FA02d — Đăng ký tài khoản
 */
export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Vui lòng nhập họ và tên.';
    if (!email.trim() || !email.includes('@')) next.email = 'Email không hợp lệ.';
    if (password.length < 6) next.password = 'Mật khẩu cần tối thiểu 6 ký tự.';
    if (confirmPassword !== password) next.confirmPassword = 'Mật khẩu nhập lại không khớp.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) {
      showPreset('required');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.register({ fullName, email, password });
      await setSession(response.data.user, response.data.tokens.accessToken, false);
      updateOnboardingDraft({ fullName: fullName.trim() });
      router.push({ pathname: ROUTES.AUTH.VERIFY_EMAIL, params: { email: email.trim() } });
    } catch (err) {
      const message =
        err instanceof HttpClientError ? err.message : 'Đăng ký không thành công.';
      setErrors({ email: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Đăng ký tài khoản" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          className="px-5">
          <View className="flex-1 justify-between pb-5 pt-4">
            <View className="gap-5">
              <View className="gap-1.5">
                <Text className="text-[24px] font-bold text-ink-primary">Tạo tài khoản mới</Text>
                <Text className="text-[14px] text-ink-secondary">
                  Bắt đầu hành trình học tập hoặc giảng dạy cùng Nét Học.
                </Text>
              </View>

              <View className="gap-3.5">
                <TextField
                  label="Họ và tên"
                  required
                  value={fullName}
                  onChangeText={(v) => {
                    setFullName(v);
                    if (errors.fullName) setErrors((e) => ({ ...e, fullName: '' }));
                  }}
                  placeholder="Nguyễn Minh Anh"
                  leftIcon={<User size={18} color={NetHocColors.textSecondary} />}
                  errorText={errors.fullName || undefined}
                />

                <TextField
                  label="Email trường học / cá nhân"
                  required
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (errors.email) setErrors((e) => ({ ...e, email: '' }));
                  }}
                  placeholder="ten@vku.udn.vn"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<Mail size={18} color={NetHocColors.textSecondary} />}
                  errorText={errors.email || undefined}
                />

                <TextField
                  label="Mật khẩu"
                  required
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (errors.password) setErrors((e) => ({ ...e, password: '' }));
                  }}
                  placeholder="Tối thiểu 6 ký tự"
                  isPassword
                  errorText={errors.password || undefined}
                />

                <TextField
                  label="Xác nhận mật khẩu"
                  required
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    if (errors.confirmPassword) setErrors((e) => ({ ...e, confirmPassword: '' }));
                  }}
                  placeholder="Nhập lại mật khẩu"
                  isPassword
                  errorText={errors.confirmPassword || undefined}
                />
              </View>
            </View>

            <View className="gap-3 pt-6">
              <Button label="Tiếp tục" loading={loading} onPress={() => void handleRegister()} />

              <Pressable
                onPress={() => router.replace(ROUTES.AUTH.LOGIN)}
                className="h-11 flex-row items-center justify-center gap-1">
                <Text className="text-[14px] text-ink-secondary">Đã có tài khoản?</Text>
                <Text className="text-[14px] font-semibold text-primary">Đăng nhập</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
