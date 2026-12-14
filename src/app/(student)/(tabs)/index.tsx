import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuthStore, useToastStore } from '@/store';

/**
 * Placeholder for F013 — Trang chủ sinh viên (will be fully built in Phase 2)
 */
export default function StudentHomeTab() {
  const user = useAuthStore((s) => s.user);
  const switchDemoRole = useAuthStore((s) => s.switchDemoRole);
  const logout = useAuthStore((s) => s.logout);
  const showPreset = useToastStore((s) => s.showPreset);

  return (
    <ScreenContainer className="bg-background px-5 pt-4">
      <View className="gap-4">
        <Badge label="Phase 1 Ready · Student Role" tone="primary" />
        <Text className="text-[24px] font-bold text-ink-primary">
          Xin chào, {user?.fullName ?? 'Minh Anh'}!
        </Text>
        <Text className="text-[14px] text-ink-secondary">
          Màn hình Trang chủ Sinh viên (F013) sẽ được triển khai chi tiết ở Phase 2.
        </Text>

        <Card className="gap-3">
          <Text className="text-[14px] font-semibold text-ink-primary">Kiểm tra nhanh Phase 0–1</Text>
          <Button
            label="Test Toast Figma (copy)"
            variant="soft"
            size="md"
            onPress={() => showPreset('copy')}
          />
          <Button
            label="Chuyển sang vai trò Giảng viên"
            variant="secondary"
            size="md"
            onPress={async () => {
              await switchDemoRole('lecturer');
              router.replace(ROUTES.LECTURER_TABS.HOME);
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
