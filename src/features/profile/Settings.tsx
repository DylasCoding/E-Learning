import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import Constants from 'expo-constants';
import { Text, Platform } from 'react-native';
import { Button, TextField } from '@/components/ui';
import { Page, Heading, Action, Hint } from '@/components/layout/Resource';
import { ROUTES as R } from '@/constants/routes';
import { apiClient, HttpClientError } from '@/services/api';
import { clearCredentials, useAuthStore } from '@/store/useAuthStore';

export async function registerDeviceNotifications(userId: string) {
  const projectId = Constants.easConfig?.projectId;
  if (Platform.OS === 'web' || !projectId)
    throw new HttpClientError({
      status: 0,
      message: 'Thông báo đẩy cần bản dựng thiết bị với EAS Project ID.',
    });
  const n = await import('expo-notifications');
  if (Platform.OS === 'android')
    await n.setNotificationChannelAsync('default', {
      name: 'Nét Học',
      importance: n.AndroidImportance.DEFAULT,
    });
  if (!(await n.requestPermissionsAsync()).granted)
    throw new HttpClientError({
      status: 0,
      message: 'Bạn chưa cấp quyền. Thông báo trong ứng dụng vẫn hoạt động.',
    });
  const token = (await n.getExpoPushTokenAsync({ projectId })).data;
  if (useAuthStore.getState().user?.id !== userId) throw new Error('Session changed');
  await apiClient.post('/devices', { token });
}

export function SettingsView({ mode }: { mode: 'password' | 'notifications' | 'support' | 'settings' }) {
  const [current, c] = useState(''),
    [password, p] = useState('');
  const { user, updateCurrentUser } = useAuthStore();
  const change = useMutation<void, Error, unknown>({
    mutationFn: async () => {
      await apiClient.post('/auth/change-password', { current, password });
      await clearCredentials();
      router.replace(R.AUTH.LOGIN);
    },
  });
  const pref = useMutation<void, Error, unknown>({
    mutationFn: async () => {
      if (!user?.push) {
        if (!user) return;
        await registerDeviceNotifications(user.id);
        if (useAuthStore.getState().user?.id !== user.id) return;
      }
      await updateCurrentUser({ push: !user?.push });
    },
  });
  return (
    <Page title="Cài đặt">
      {mode === 'password' ? (
        <>
          <Heading>Đổi mật khẩu</Heading>
          <TextField label="Mật khẩu hiện tại" value={current} onChangeText={c} isPassword />
          <TextField isPassword label="Mật khẩu mới (từ 12 ký tự)" value={password} onChangeText={p} />
          <Action label="Đổi mật khẩu và đăng xuất" task={change} />
        </>
      ) : mode === 'notifications' ? (
        <>
          <Button label="Thông báo trong ứng dụng" onPress={() => router.push(R.SHARED.NOTIFICATIONS)} />
          <Hint>Tùy chọn nhận thông báo trên thiết bị</Hint>
          <Action
            label={user?.push ? 'Tắt thông báo thiết bị' : 'Cho phép thông báo thiết bị'}
            task={pref}
          />
        </>
      ) : mode === 'support' ? (
        <>
          <Heading>Trợ giúp</Heading>
          <Text>
            Để tham gia lớp, nhập mã do giảng viên cung cấp rồi kiểm tra trạng thái tại Lớp học. Nếu quên
            mật khẩu, hãy chọn Quên mật khẩu trên màn hình đăng nhập.
          </Text>
          <Hint>
            Kênh hỗ trợ trực tuyến chưa được cấu hình. Để yêu cầu đóng tài khoản, hãy liên hệ nhà trường.
          </Hint>
        </>
      ) : (
        <>
          <Button label="Chỉnh sửa hồ sơ" onPress={() => router.push(R.SHARED.EDIT_PROFILE)} />
          <Button label="Đổi mật khẩu" onPress={() => router.push(R.SHARED.CHANGE_PASSWORD)} />
          <Button
            label="Cài đặt thông báo"
            onPress={() => router.push(R.SHARED.NOTIFICATION_SETTINGS)}
          />
          <Button label="Trợ giúp" onPress={() => router.push(R.SHARED.HELP)} />
        </>
      )}
    </Page>
  );
}
