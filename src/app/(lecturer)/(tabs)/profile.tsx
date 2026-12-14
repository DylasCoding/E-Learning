import { router } from 'expo-router';
import { View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Avatar, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store';

export default function LecturerProfileTab() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <ScreenContainer>
      <AppHeader title="Tài khoản giảng viên" showBack={false} />
      <View className="gap-4 p-5">
        <Card className="items-center gap-3 py-6">
          <Avatar name={user?.fullName ?? 'Trần Quốc Bảo'} size="xl" />
          <Button
            label="Đăng xuất"
            variant="outline"
            size="md"
            onPress={async () => {
              await logout();
              router.replace(ROUTES.AUTH.LOGIN);
            }}
          />
        </Card>
      </View>
    </ScreenContainer>
  );
}
