import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout';
import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { apiClient } from '@/services/api';
import { errorMessage } from '@/services/api/query';

export function Verify() {
  const { token, purpose, email } = useLocalSearchParams<{
    token?: string;
    purpose?: string;
    email?: string;
  }>();
  const reset = purpose === 'reset';
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState(email ?? '');
  const action = useMutation({
    mutationFn: () =>
      !token
        ? apiClient.post('/auth/resend', { email: address })
        : apiClient.post(
            reset ? '/auth/reset-password' : '/auth/verify-email',
            reset ? { token, password } : { token },
          ),
    onSuccess: () => {
      if (token) router.replace(ROUTES.AUTH.LOGIN);
    },
  });
  return (
    <ScreenContainer>
      <View className="flex-1 justify-center gap-5 px-5">
        <Text className="text-[26px] font-bold text-ink-primary">
          {reset ? 'Đặt lại mật khẩu' : token ? 'Xác thực tài khoản' : 'Kiểm tra hộp thư của bạn'}
        </Text>
        {!token && <TextField label="Email" value={address} onChangeText={setAddress} />}
        {reset && (
          <TextField
            label="Mật khẩu mới (từ 12 ký tự)"
            isPassword
            value={password}
            onChangeText={setPassword}
          />
        )}
        {action.isError && <Text className="text-danger">{errorMessage(action.error)}</Text>}
        {action.isSuccess && !token && <Text>Đã tiếp nhận yêu cầu. Hãy kiểm tra email.</Text>}
        <Button
          label={token ? 'Xác nhận' : 'Gửi lại liên kết'}
          loading={action.isPending}
          onPress={() => action.mutate()}
        />
        <Button variant="ghost" label="Đăng nhập" onPress={() => router.replace(ROUTES.AUTH.LOGIN)} />
      </View>
    </ScreenContainer>
  );
}
