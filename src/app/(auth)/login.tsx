import { router } from 'expo-router';
import { AlertCircle, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { BrandHeader, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { authService } from '@/features/auth';
import { HttpClientError } from '@/services/api';
import { useAuthStore, useToastStore } from '@/store';

/**
 * FA01 & FA01b — Đăng nhập (Mặc định & Lỗi xác thực)
 */
export default function LoginScreen() {
  const [email, setEmail] = useState('anhnm.23itb@vku.udn.vn');
  const [password, setPassword] = useState('password123');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showToast = useToastStore((s) => s.show);

  const handleLogin = async () => {
    setAuthError(null);
    if (!email.trim() || !password.trim()) {
      setAuthError('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.login({ email, password });
      const { user, tokens } = response.data;
      await setSession(user, tokens.accessToken, true);
      showToast(`Chào mừng trở lại, ${user.fullName}!`, 'success');
      router.replace(
        user.role === 'lecturer' ? ROUTES.LECTURER_TABS.HOME : ROUTES.STUDENT_TABS.HOME
      );
    } catch (err) {
      const message =
        err instanceof HttpClientError
          ? err.message
          : 'Không thể đăng nhập lúc này. Vui lòng thử lại.';
      setAuthError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    updateOnboardingDraft({ fullName: 'Nguyễn Minh Anh' });
    router.push(ROUTES.AUTH.ROLE);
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
          <View className="flex-1 justify-between pb-4 pt-2">
            <View className="gap-6">
              <BrandHeader />

              <View className="gap-2">
                <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
                  Đăng nhập
                </Text>
                <Text className="text-[14px] leading-[21px] text-ink-secondary">
                  Chào mừng trở lại. Nhập thông tin để tiếp tục học tập.
                </Text>
              </View>

              {authError ? (
                <View className="flex-row items-start gap-2.5 rounded-[12px] border border-danger/30 bg-danger-soft p-3.5">
                  <AlertCircle size={18} color={NetHocColors.error} />
                  <Text className="flex-1 text-[13px] font-medium leading-[19px] text-danger">
                    {authError}
                  </Text>
                </View>
              ) : null}

              <View className="gap-3">
                <TextField
                  label="Email"
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="name@school.edu.vn"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<Mail size={18} color={NetHocColors.textSecondary} />}
                  errorText={authError ? ' ' : undefined}
                />

                <TextField
                  label="Mật khẩu"
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Nhập mật khẩu"
                  isPassword
                />

                <View className="flex-row items-center justify-between pt-0.5">
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={() => {
                        setEmail('anhnm.23itb@vku.udn.vn');
                        setPassword('password123');
                        setAuthError(null);
                      }}
                      className="rounded-full bg-primary-soft px-2.5 py-1">
                      <Text className="text-[11px] font-semibold text-primary">Demo SV</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setEmail('baotq@vku.udn.vn');
                        setPassword('password123');
                        setAuthError(null);
                      }}
                      className="rounded-full bg-slate-200 px-2.5 py-1">
                      <Text className="text-[11px] font-semibold text-ink-primary">Demo GV</Text>
                    </Pressable>
                  </View>

                  <Pressable onPress={() => router.push(ROUTES.AUTH.FORGOT_PASSWORD)}>
                    <Text className="text-[14px] font-semibold text-primary">Quên mật khẩu?</Text>
                  </Pressable>
                </View>
              </View>

              <View className="flex-row items-center gap-3">
                <View className="h-px flex-1 bg-border" />
                <Text className="text-[12px] text-ink-secondary">hoặc</Text>
                <View className="h-px flex-1 bg-border" />
              </View>

              <Pressable
                onPress={handleGoogleLogin}
                className="h-12 w-full flex-row items-center justify-center gap-3 rounded-[12px] border border-border bg-surface active:bg-slate-50">
                <Text className="text-[18px] font-bold text-[#4285f5]">G</Text>
                <Text className="text-[14px] font-medium text-ink-primary">
                  Tiếp tục với Google
                </Text>
              </Pressable>
            </View>

            <View className="gap-3 pt-6">
              <Button label="Đăng nhập" loading={loading} onPress={() => void handleLogin()} />

              <Pressable
                onPress={() => router.push(ROUTES.AUTH.REGISTER)}
                className="h-11 flex-row items-center justify-center gap-1">
                <Text className="text-[14px] text-ink-secondary">Chưa có tài khoản?</Text>
                <Text className="text-[14px] font-semibold text-primary">Đăng ký ngay</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
