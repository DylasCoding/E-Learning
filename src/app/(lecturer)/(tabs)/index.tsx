import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store';

export default function LecturerHomeTab() {
  const user = useAuthStore((s) => s.user);
  const switchDemoRole = useAuthStore((s) => s.switchDemoRole);
  const logout = useAuthStore((s) => s.logout);

  return (
    <ScreenContainer className="bg-background px-5 pt-4">
      <View className="gap-4">
        <Badge label="Phase 1 Ready · Lecturer Role" tone="success" />
        <Text className="text-[24px] font-bold text-ink-primary">
          Xin chào, {user?.fullName ?? 'ThS. Trần Quốc Bảo'}!
        </Text>
        <Text className="text-[14px] text-ink-secondary">
          Màn hình Trang chủ Giảng viên (F051) sẽ được triển khai chi tiết ở Phase 6.
        </Text>

        <Card className="gap-3">
          <Button
            label="Chuyển sang vai trò Sinh viên"
            variant="secondary"
            size="md"
            onPress={async () => {
              await switchDemoRole('student');
              router.replace(ROUTES.STUDENT_TABS.HOME);
            }}
          />
          <Button
            label="Đăng xuất (về FA01)"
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
