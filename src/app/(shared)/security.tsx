import { SettingsView } from '@/features/profile';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { ChevronRight, KeyRound, ShieldCheck, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Card, ConfirmModal } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F099 (Bảo mật tài khoản) + F104 (Xác nhận xóa tài khoản)
 */
export default function SecurityScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <SettingsView mode="settings" />;
}
function DemoScreen() {
  const [twoFactor, setTwoFactor] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const logout = useAuthStore((s) => s.logout);
  const showToast = useToastStore((s) => s.show);

  const handleDeleteAccount = async () => {
    setDeleteOpen(false);
    await logout();
    showToast('Yêu cầu xóa tài khoản đã được xử lý (demo)', 'warning');
    router.replace(ROUTES.AUTH.LOGIN);
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Bảo mật tài khoản" />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <Card padded={false} className="overflow-hidden">
          <Pressable
            onPress={() => router.push(ROUTES.SHARED.CHANGE_PASSWORD)}
            className="flex-row items-center gap-3 px-4 py-4 active:bg-slate-50">
            <KeyRound size={20} color={NetHocColors.primary} />
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-ink-primary">Đổi mật khẩu</Text>
              <Text className="text-[12px] text-ink-secondary">Cập nhật lần cuối: 30 ngày trước</Text>
            </View>
            <ChevronRight size={18} color={NetHocColors.textMuted} />
          </Pressable>

          <View className="h-px bg-border" />

          <View className="flex-row items-center gap-3 px-4 py-4">
            <ShieldCheck size={20} color={NetHocColors.success} />
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-ink-primary">
                Xác thực hai bước (2FA)
              </Text>
              <Text className="text-[12px] text-ink-secondary">
                Tăng cường bảo vệ tài khoản khi đăng nhập thiết bị mới
              </Text>
            </View>
            <Switch value={twoFactor} onValueChange={setTwoFactor} />
          </View>
        </Card>

        <Card padded={false} className="overflow-hidden border-danger/30">
          <Pressable
            onPress={() => setDeleteOpen(true)}
            className="flex-row items-center gap-3 px-4 py-4 active:bg-danger-soft/30">
            <Trash2 size={20} color={NetHocColors.error} />
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-danger">Xóa tài khoản vĩnh viễn</Text>
              <Text className="text-[12px] text-ink-secondary">
                Hành động này không thể hoàn tác
              </Text>
            </View>
            <ChevronRight size={18} color={NetHocColors.error} />
          </Pressable>
        </Card>
      </ScrollView>

      {/* F104 — Xác nhận xóa tài khoản */}
      <ConfirmModal
        visible={deleteOpen}
        title="Xóa tài khoản vĩnh viễn?"
        description="Toàn bộ tiến độ học tập, ghi chú và dữ liệu cá nhân của bạn trên Nét Học sẽ bị xóa và không thể khôi phục."
        confirmLabel="Xóa tài khoản"
        cancelLabel="Hủy"
        confirmVariant="danger"
        onConfirm={() => void handleDeleteAccount()}
        onCancel={() => setDeleteOpen(false)}
      />
    </ScreenContainer>
  );
}
