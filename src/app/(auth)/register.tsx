import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, TextField } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { AuthTopBar, authService } from '@/features/auth';
import { HttpClientError } from '@/services/api';
import { useAuthStore, useToastStore } from '@/store';

/**
 * FA02, FA02c, FA02d — Đăng ký tài khoản (khớp Figma node 759:25602)
 */
export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Vui lòng nhập họ và tên.';
    if (!email.trim() || !email.includes('@')) next.email = 'Email không hợp lệ.';
    if (password.length < (APP_CONFIG.useMockApi ? 8 : 12)) next.password = APP_CONFIG.useMockApi ? 'Vui lòng dùng mật khẩu từ 8 ký tự.' : 'Vui lòng dùng mật khẩu từ 12 ký tự.';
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
      if (APP_CONFIG.useMockApi && "user" in response.data) await setSession(response.data.user, response.data.tokens.accessToken, false);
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
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          className="px-5">
          <View className="flex-1 justify-between pb-11 pt-2">
            <View className="gap-5">
              <AuthTopBar rightLabel="Tạo tài khoản mới" />

              <View className="gap-2">
                <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
                  Đăng ký
                </Text>
                <Text className="max-w-[330px] text-[14px] leading-[21px] text-ink-secondary">
                  Tạo tài khoản để bắt đầu hành trình học tập cùng Nét Học.
                </Text>
              </View>

              <View className="mt-0.5 gap-[15px]">
                <TextField
                  label="Họ và tên"
                  value={fullName}
                  onChangeText={(v) => {
                    setFullName(v);
                    if (errors.fullName) setErrors((e) => ({ ...e, fullName: '' }));
                  }}
                  placeholder=""
                  helperText="Dùng tên thật để giảng viên nhận ra bạn."
                  leftIcon={
                    <Image
                      source={require('@/assets/figma/icon-user-blue.svg')}
                      style={{ width: 20, height: 20 }}
                      contentFit="contain"
                    />
                  }
                  errorText={errors.fullName || undefined}
                />

                <TextField
                  label="Email"
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (errors.email) setErrors((e) => ({ ...e, email: '' }));
                  }}
                  placeholder=""
                  keyboardType="email-address"
                  autoCapitalize="none"
                  helperText="Dùng email trường hoặc email cá nhân."
                  leftIcon={
                    <Image
                      source={require('@/assets/figma/icon-mail-blue.svg')}
                      style={{ width: 20, height: 20 }}
                      contentFit="contain"
                    />
                  }
                  errorText={errors.email || undefined}
                />

                <TextField
                  label="Mật khẩu"
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (errors.password) setErrors((e) => ({ ...e, password: '' }));
                  }}
                  placeholder=""
                  isPassword
                  helperText={APP_CONFIG.useMockApi ? 'Tối thiểu 8 ký tự, kết hợp chữ và số.' : 'Tối thiểu 12 ký tự, tối đa 128 ký tự.'}
                  maxLength={APP_CONFIG.useMockApi?undefined:128}
                  errorText={errors.password || undefined}
                />
              </View>

              <Text className="px-2 text-center text-[12px] leading-[18px] text-ink-secondary">
                Bằng cách đăng ký, bạn đồng ý với Điều khoản sử dụng và Chính sách bảo mật của Nét
                Học.
              </Text>
            </View>

            <View className="gap-3 pt-6">
              <Button label="Tạo tài khoản" loading={loading} onPress={() => void handleRegister()} />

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
