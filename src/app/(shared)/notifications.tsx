import { Notifications } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Bell, CheckCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Card, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

/**
 * F093 — Hộp thông báo hệ thống
 */
export default function NotificationsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Notifications />;
}
function DemoScreen() {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const user = useAuthStore((s) => s.user);
  const notifications = useMockDbStore((s) => s.notifications);
  const markAllNotificationsRead = useMockDbStore((s) => s.markAllNotificationsRead);
  const showToast = useToastStore((s) => s.show);

  const currentRole = user?.role ?? 'student';
  const roleNotifications = notifications.filter((n) => n.targetRole === currentRole);

  const visible =
    filter === 'unread' ? roleNotifications.filter((n) => !n.read) : roleNotifications;

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Thông báo"
        rightSlot={
          <Pressable
            onPress={() => {
              markAllNotificationsRead(currentRole);
              showToast('Đã đánh dấu đọc tất cả thông báo', 'success');
            }}
            className="flex-row items-center gap-1 rounded-[10px] bg-primary-soft px-2.5 py-1.5">
            <CheckCheck size={15} color={NetHocColors.primary} />
            <Text className="text-[12px] font-semibold text-primary">Đọc hết</Text>
          </Pressable>
        }
      />

      <View className="flex-row gap-2 px-5 pt-3">
        {(
          [
            { key: 'all', label: `Tất cả (${roleNotifications.length})` },
            {
              key: 'unread',
              label: `Chưa đọc (${roleNotifications.filter((n) => !n.read).length})`,
            },
          ] as const
        ).map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setFilter(tab.key)}
            className={cn(
              'rounded-full px-3.5 py-1.5',
              filter === tab.key ? 'bg-primary' : 'border border-border bg-surface'
            )}>
            <Text
              className={cn(
                'text-[12px] font-semibold',
                filter === tab.key ? 'text-white' : 'text-ink-secondary'
              )}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        className="flex-1 px-5 pt-3"
        contentContainerStyle={{ paddingBottom: 32, gap: 10 }}>
        {visible.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Bell size={26} color={NetHocColors.primary} />}
              title="Không có thông báo mới"
              description="Bạn đã đọc toàn bộ thông báo từ lớp học và hệ thống."
            />
          </Card>
        ) : (
          visible.map((noti) => (
            <Card
              key={noti.id}
              className={cn('gap-1.5', !noti.read && 'border-primary/30 bg-primary-soft/25')}>
              <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 text-[14px] font-bold text-ink-primary">{noti.title}</Text>
                {!noti.read ? <Badge label="Mới" tone="primary" /> : null}
              </View>
              <Text className="text-[13px] leading-[19px] text-ink-secondary">{noti.body}</Text>
              <Text className="text-[11px] text-ink-muted">{noti.time}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
