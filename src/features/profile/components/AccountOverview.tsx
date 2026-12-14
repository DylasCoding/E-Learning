import { router } from 'expo-router';
import {
  Archive,
  Award,
  Bell,
  ChevronRight,
  HelpCircle,
  LogOut,
  Repeat,
  Settings,
  Shield,
  UserPen,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Avatar, Badge, Card, ConfirmModal } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';

interface MenuItemProps {
  icon: ReactNode;
  label: string;
  badgeText?: string;
  danger?: boolean;
  onPress: () => void;
}

function MenuItem({ icon, label, badgeText, danger, onPress }: MenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3.5 active:bg-slate-50">
      <View className="h-9 w-9 items-center justify-center rounded-[10px] bg-background">
        {icon}
      </View>
      <Text
        className={
          danger
            ? 'flex-1 text-[14px] font-semibold text-danger'
            : 'flex-1 text-[14px] font-medium text-ink-primary'
        }>
        {label}
      </Text>
      {badgeText ? <Badge label={badgeText} tone="primary" /> : null}
      <ChevronRight size={18} color={NetHocColors.textMuted} />
    </Pressable>
  );
}

/**
 * Shared Profile overview for F094 (Sinh viên) & F101 (Giảng viên) + F103 (Modal đăng xuất)
 */
export function AccountOverview({ role }: { role: 'student' | 'lecturer' }) {
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const user = useAuthStore((s) => s.user);
  const switchDemoRole = useAuthStore((s) => s.switchDemoRole);
  const logout = useAuthStore((s) => s.logout);
  const notifications = useMockDbStore((s) => s.notifications);
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = role === 'lecturer';
  const unreadNoti = notifications.filter((n) => !n.read).length;
  const activeCount = classes.filter(
    (c) => c.status === 'active' && c.enrollmentStatus === 'joined'
  ).length;

  const displayName =
    user?.fullName ?? (isLecturer ? 'ThS. Trần Quốc Bảo' : 'Nguyễn Minh Anh');
  const displaySchool = user?.school ?? 'Trường ĐH CNTT & TT Việt - Hàn (VKU)';

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    await logout();
    showToast('Đã đăng xuất khỏi tài khoản', 'info');
    router.replace(ROUTES.AUTH.LOGIN);
  };

  const handleSwitchRole = async () => {
    const nextRole = isLecturer ? 'student' : 'lecturer';
    await switchDemoRole(nextRole);
    showToast(
      `Đã chuyển sang giao diện ${nextRole === 'lecturer' ? 'Giảng viên' : 'Sinh viên'}`,
      'success'
    );
    router.replace(
      nextRole === 'lecturer' ? ROUTES.LECTURER_TABS.HOME : ROUTES.STUDENT_TABS.HOME
    );
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title={isLecturer ? 'Tài khoản giảng viên' : 'Tài khoản'} showBack={false} />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Profile Header Card */}
        <Card className="flex-row items-center gap-4">
          <Avatar name={displayName} size="lg" />
          <View className="flex-1 gap-1">
            <Text className="text-[17px] font-bold text-ink-primary">{displayName}</Text>
            <Text className="text-[12px] text-ink-secondary" numberOfLines={1}>
              {isLecturer ? 'Giảng viên' : 'Sinh viên'} · {displaySchool}
            </Text>
            <View className="pt-0.5">
              <Badge
                label={
                  isLecturer
                    ? `${classes.length} lớp giảng dạy · Học kỳ I`
                    : `${activeCount} lớp đang học · 38/60 phút hôm nay`
                }
                tone="primary"
              />
            </View>
          </View>
        </Card>

        {/* Main Profile Actions */}
        <Card padded={false} className="overflow-hidden">
          <MenuItem
            icon={<UserPen size={18} color={NetHocColors.primary} />}
            label="Chỉnh sửa hồ sơ"
            onPress={() => router.push(ROUTES.SHARED.EDIT_PROFILE)}
          />
          <View className="h-px bg-border" />
          <MenuItem
            icon={<Bell size={18} color={NetHocColors.primary} />}
            label="Hộp thông báo hệ thống"
            badgeText={unreadNoti > 0 ? `${unreadNoti} mới` : undefined}
            onPress={() => router.push(ROUTES.SHARED.NOTIFICATIONS)}
          />
          {!isLecturer ? (
            <>
              <View className="h-px bg-border" />
              <MenuItem
                icon={<Award size={18} color={NetHocColors.warning} />}
                label="Thành tích & Huy hiệu"
                onPress={() =>
                  showToast('Huy hiệu & thành tích (F050) sẽ mở ở Phase 5', 'info')
                }
              />
              <View className="h-px bg-border" />
              <MenuItem
                icon={<Archive size={18} color={NetHocColors.textSecondary} />}
                label="Lớp đã lưu trữ"
                onPress={() => router.push(ROUTES.STUDENT_TABS.CLASSES)}
              />
            </>
          ) : null}
        </Card>

        {/* Settings & Security */}
        <Card padded={false} className="overflow-hidden">
          <MenuItem
            icon={<Settings size={18} color={NetHocColors.textPrimary} />}
            label="Cài đặt"
            onPress={() => router.push(ROUTES.SHARED.SETTINGS)}
          />
          <View className="h-px bg-border" />
          <MenuItem
            icon={<Bell size={18} color={NetHocColors.textPrimary} />}
            label="Cài đặt thông báo"
            onPress={() => router.push(ROUTES.SHARED.NOTIFICATION_SETTINGS)}
          />
          <View className="h-px bg-border" />
          <MenuItem
            icon={<Shield size={18} color={NetHocColors.textPrimary} />}
            label="Bảo mật tài khoản"
            onPress={() => router.push(ROUTES.SHARED.SECURITY)}
          />
          <View className="h-px bg-border" />
          <MenuItem
            icon={<HelpCircle size={18} color={NetHocColors.textPrimary} />}
            label="Trợ giúp và hỗ trợ"
            onPress={() => router.push(ROUTES.SHARED.HELP)}
          />
        </Card>

        {/* Demo Switcher & Logout */}
        <Card padded={false} className="overflow-hidden">
          <MenuItem
            icon={<Repeat size={18} color={NetHocColors.primary} />}
            label={isLecturer ? 'Chuyển sang giao diện Sinh viên' : 'Chuyển sang giao diện Giảng viên'}
            onPress={() => void handleSwitchRole()}
          />
          <View className="h-px bg-border" />
          <MenuItem
            icon={<LogOut size={18} color={NetHocColors.error} />}
            label="Đăng xuất"
            danger
            onPress={() => setLogoutConfirmOpen(true)}
          />
        </Card>

        <Text className="text-center text-[12px] text-ink-secondary">
          Nét Học · Học mỗi ngày, vững tương lai
        </Text>
      </ScrollView>

      {/* F103 — Xác nhận đăng xuất */}
      <ConfirmModal
        visible={logoutConfirmOpen}
        title="Đăng xuất khỏi Nét Học?"
        description="Phiên đăng nhập hiện tại sẽ kết thúc. Bạn có thể đăng nhập lại bất cứ lúc nào."
        confirmLabel="Đăng xuất"
        cancelLabel="Hủy"
        confirmVariant="danger"
        onConfirm={() => void handleLogout()}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}
