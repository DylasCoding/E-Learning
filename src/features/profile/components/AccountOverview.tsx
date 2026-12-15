import { useProfilePhoto } from '@/features/profile/useProfilePhoto';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Award,
  Bell,
  ChevronRight,
  HelpCircle,
  LogOut,
  MoreVertical,
  Pencil,
  Repeat,
  ShieldCheck,
  SquarePen,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Avatar, Badge, ConfirmModal } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useResource } from '@/services/api/resources';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F094 (Tài khoản SV) & F101 (Tài khoản GV) + F103 (Xác nhận đăng xuất) khớp Figma node 759:28099
 */
import { APP_CONFIG } from '@/constants/config';

interface ProfileRowProps {
  icon: ReactNode;
  label: string;
  badgeText?: string;
  danger?: boolean;
  onPress: () => void;
}

/**
 * Individual white rounded-[16px] row card with #dbeafe icon square & blue chevron
 * matching Figma F094 (node 759:28099).
 */
function ProfileRowCard({ icon, label, badgeText, danger, onPress }: ProfileRowProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-[12px] rounded-[12px] bg-surface p-[8px] active:opacity-85"
    >
      <View
        className={
          danger
            ? 'h-11 w-11 items-center justify-center rounded-[12px] bg-danger-soft'
            : 'h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft'
        }
      >
        {icon}
      </View>
      <Text
        className={
          danger
            ? 'flex-1 text-[14px] font-medium text-danger'
            : 'flex-1 text-[14px] font-medium text-ink-primary'
        }
      >
        {label}
      </Text>
      {badgeText ? <Badge label={badgeText} tone="primary" /> : null}
      <ChevronRight size={18} color={danger ? NetHocColors.error : NetHocColors.primary} />
    </Pressable>
  );
}
export function AccountOverview({ role }: { role: 'student' | 'lecturer' }) {
  return APP_CONFIG.useMockApi ? <DemoAccount role={role} /> : <RealAccount role={role} />;
}
function RealAccount({ role }: { role: 'student' | 'lecturer' }) {
  const unread = useResource<number>('/notifications/unread', true, 30000);
  return <Profile role={role} unreadNoti={unread.data} />;
}
function DemoAccount({ role }: { role: 'student' | 'lecturer' }) {
  const notifications = useMockDbStore((s) => s.notifications);
  return (
    <Profile
      role={role}
      unreadNoti={notifications.filter((n) => n.targetRole === role && !n.read).length}
    />
  );
}
function Profile({ role, unreadNoti }: { unreadNoti?: number; role: 'student' | 'lecturer' }) {
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const {photo}=useProfilePhoto();
  const user = useAuthStore((s) => s.user);
  const switchDemoRole = useAuthStore((s) => s.switchDemoRole);
  const logout = useAuthStore((s) => s.logout);

  const showToast = useToastStore((s) => s.show);

  const isLecturer = role === 'lecturer';

  const displayName = user?.fullName ?? '';

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    try {
      await logout();
    } catch {
      showToast('Đăng xuất thất bại. Vui lòng thử lại.', 'error');
      return;
    }
    showToast('Đã đăng xuất khỏi tài khoản', 'info');
    router.replace(ROUTES.AUTH.LOGIN);
  };

  const handleSwitchRole = async () => {
    const nextRole = isLecturer ? 'student' : 'lecturer';
    await switchDemoRole(nextRole);
    showToast(
      `Đã chuyển sang giao diện ${nextRole === 'lecturer' ? 'Giảng viên' : 'Sinh viên'}`,
      'success',
    );
    router.replace(nextRole === 'lecturer' ? ROUTES.LECTURER_TABS.HOME : ROUTES.STUDENT_TABS.HOME);
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView
        className="flex-1 px-5 pt-3"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="h-[40px] flex-row items-center gap-[8px]">
          {isLecturer && (
            <Pressable
              accessibilityLabel="Quay lại"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace(ROUTES.LECTURER_TABS.HOME)
              }
              className="h-11 w-11 justify-center"
            >
              <Image
                source={require('@/assets/figma/icon-back.svg')}
                style={{ width: 24, height: 24 }}
              />
            </Pressable>
          )}
          <Text
            className={
              isLecturer
                ? 'text-[24px] font-bold tracking-[-0.6px] text-ink-primary'
                : 'text-[28px] font-bold tracking-[-0.6px] text-ink-primary'
            }
          >
            {isLecturer ? 'Tài khoản giảng viên' : 'Tài khoản'}
          </Text>
        </View>

        {/* Top User Summary Card matching Figma F094 */}
        <View className="gap-[12px] rounded-[16px] border border-border bg-surface p-[15px]">
          <View className="flex-row items-center gap-[12px]">
            <Avatar uri={photo.data??undefined} name={displayName} size="lg" />
            <View className="flex-1 gap-0.5">
              <Text className="text-[18px] font-bold text-ink-primary">{displayName}</Text>
              {isLecturer ? (
                <Text className="text-[12px] leading-[17px] text-ink-secondary">
                  {['Giảng viên', user?.school].filter(Boolean).join(' · ')}
                </Text>
              ) : (
                <Pressable onPress={() => router.push(ROUTES.STUDENT_GRADES.OVERVIEW)}>
                  <Text className="text-[12px] leading-[17px] text-ink-secondary">
                    Xem bảng điểm
                  </Text>
                </Pressable>
              )}
            </View>
            <Pressable
              onPress={() => router.push(ROUTES.SHARED.EDIT_PROFILE)}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center"
            >
              <SquarePen size={20} color={NetHocColors.primary} />
            </Pressable>
          </View>

          <Text className="text-[13px] leading-[18px] text-ink-secondary">
            {[user?.academicYear && 'Năm '+user.academicYear,user?.department, !isLecturer && user?.studentCode].filter(Boolean).join(' · ') ||
              user?.school ||
              user?.email}
          </Text>
        </View>

        <View className="gap-[8px]">
          <ProfileRowCard
            icon={<Pencil size={18} color={NetHocColors.primary} />}
            label="Chỉnh sửa hồ sơ"
            onPress={() => router.push(ROUTES.SHARED.EDIT_PROFILE)}
          />

          {!isLecturer ? (
            <>
              <ProfileRowCard
                icon={<Award size={18} color={NetHocColors.primary} />}
                label="Thành Tích"
                onPress={() => router.push(ROUTES.STUDENT_GRADES.BADGES)}
              />
            </>
          ) : null}
          <ProfileRowCard
            icon={
              <Image
                source={require('@/assets/figma/brand-book-blue.svg')}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            }
            label="Lớp đã lưu trữ"
            onPress={() =>
              isLecturer
                ? router.push({
                    pathname: ROUTES.LECTURER_TABS.CLASSES,
                    params: { view: 'archived' },
                  })
                : router.push({
                    pathname: ROUTES.STUDENT_TABS.CLASSES,
                    params: { archived: 'true' },
                  })
            }
          />

          <ProfileRowCard
            icon={<MoreVertical size={18} color={NetHocColors.primary} />}
            label="Cài đặt"
            onPress={() => router.push(ROUTES.SHARED.SETTINGS)}
          />

          <ProfileRowCard
            icon={<Bell size={18} color={NetHocColors.primary} />}
            label="Cài đặt thông báo"
            badgeText={unreadNoti && unreadNoti > 0 ? `${unreadNoti}` : undefined}
            onPress={() => router.push(ROUTES.SHARED.NOTIFICATION_SETTINGS)}
          />

          <ProfileRowCard
            icon={<ShieldCheck size={18} color={NetHocColors.primary} />}
            label="Bảo mật tài khoản"
            onPress={() => router.push(ROUTES.SHARED.SECURITY)}
          />

          <ProfileRowCard
            icon={<HelpCircle size={18} color={NetHocColors.primary} />}
            label="Trợ giúp"
            onPress={() => router.push(ROUTES.SHARED.HELP)}
          />

          {APP_CONFIG.useMockApi && (
            <ProfileRowCard
              icon={<Repeat size={18} color={NetHocColors.primary} />}
              label={
                isLecturer ? 'Chuyển sang giao diện Sinh viên' : 'Chuyển sang giao diện Giảng viên'
              }
              onPress={() => void handleSwitchRole()}
            />
          )}

          <ProfileRowCard
            icon={<LogOut size={20} color={NetHocColors.primary} />}
            label="Đăng xuất"
            onPress={() => setLogoutConfirmOpen(true)}
          />
        </View>

        <Text className="pt-2 text-center text-[12px] text-ink-secondary">
          Nét Học · Học mỗi ngày, vững tương lai
        </Text>
      </ScrollView>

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
