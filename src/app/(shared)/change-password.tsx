import { SettingsView } from '@/features/profile';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, TextField } from '@/components/ui';
import { useToastStore } from '@/store';

/**
 * F102 — Đổi mật khẩu
 */
export default function ChangePasswordScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <SettingsView mode="password" />;
}
function DemoScreen() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | undefined>();

  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const handleSubmit = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showPreset('required');
      return;
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu mới cần tối thiểu 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    showToast('Đã cập nhật mật khẩu thành công', 'success');
    if (router.canGoBack()) router.back();
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Đổi mật khẩu" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1 px-5 pt-5"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
          <View className="flex-1 justify-between gap-6">
            <View className="gap-4">
              <TextField
                label="Mật khẩu hiện tại"
                required
                isPassword
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Nhập mật khẩu hiện tại"
              />
              <TextField
                label="Mật khẩu mới"
                required
                isPassword
                value={newPassword}
                onChangeText={(v) => {
                  setNewPassword(v);
                  if (error) setError(undefined);
                }}
                placeholder="Tối thiểu 6 ký tự"
              />
              <TextField
                label="Nhập lại mật khẩu mới"
                required
                isPassword
                value={confirmPassword}
                onChangeText={(v) => {
                  setConfirmPassword(v);
                  if (error) setError(undefined);
                }}
                placeholder="Nhập lại mật khẩu mới"
                errorText={error}
              />
            </View>

            <Button label="Cập nhật mật khẩu" onPress={handleSubmit} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
