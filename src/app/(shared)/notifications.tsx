import { router, type Href } from 'expo-router';
import { useResource, useWrite } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { Bell, CheckCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card, EmptyState, SkeletonCard } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

/**
 * F093 — Hộp thông báo hệ thống
 */
export default function NotificationsScreen() {
  const demo = APP_CONFIG.useMockApi;
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const user = useAuthStore((s) => s.user);
  const notifications = useMockDbStore((s) => s.notifications);
  const [skip, page] = useState(0);
  const rows = useResource<Notice[]>('/notifications?skip=' + skip + '&unread=' + (filter === 'unread'), !demo, 20000);
  const unread = useResource<number>('/notifications/unread', !demo, 20000);
  const markAllNotificationsRead = useMockDbStore((s) => s.markAllNotificationsRead);
  const showToast = useToastStore((s) => s.show);
  const all = useWrite('/notifications/all/read', () => showToast('Đã đánh dấu đọc tất cả thông báo', 'success'));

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
            disabled={all.isPending}
            accessibilityRole="button"
            onPress={() => {
              if (!demo) {
                all.mutate({});
                return;
              }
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
            { key: 'all', label: demo ? `Tất cả (${roleNotifications.length})` : 'Tất cả' },
            {
              key: 'unread',
              label: `Chưa đọc (${demo ? roleNotifications.filter((n) => !n.read).length : unread.data ?? '…'})`,
            },
          ] as const
        ).map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => { page(0); setFilter(tab.key); }}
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
        {all.error && <Text accessibilityRole="alert" className="text-danger">Không thể đánh dấu đã đọc. Hãy thử lại.</Text>}
        {!demo && rows.error ? <Result query={rows}>{() => null}</Result>
          : !demo && rows.isLoading ? <SkeletonCard />
          : (demo ? visible.length : rows.data?.length ?? 0) === 0 ? (
          <Card>
            <EmptyState
              icon={<Bell size={26} color={NetHocColors.primary} />}
              title="Không có thông báo mới"
              description="Bạn đã đọc toàn bộ thông báo từ lớp học và hệ thống."
            />
          </Card>
        ) : !demo ? rows.data?.map((n) => <NotificationCard key={n.id} notice={n} />) : (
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
        {!demo && skip > 0 && <Button label="Trang trước" variant="ghost" onPress={() => page(skip - 50)} />}
        {!demo && rows.data?.length === 50 && <Button label="Trang sau" variant="ghost" onPress={() => page(skip + 50)} />}
      </ScrollView>
    </ScreenContainer>
  );
}

type Notice = { id: string; title: string; read: boolean; path: string; createdAt: string };
function NotificationCard({ notice }: { notice: Notice }) {
  const mark = useWrite('/notifications/' + notice.id + '/read', () => router.push(notice.path as Href));
  return (
    <Card
      onPress={() => !mark.isPending && mark.mutate({})}
      className={cn('gap-1.5', !notice.read && 'border-primary/30 bg-primary-soft/25')}>
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-[14px] font-bold text-ink-primary">{notice.title}</Text>
        {!notice.read && <Badge label="Mới" tone="primary" />}
      </View>
      <Text className="text-[11px] text-ink-muted">
        {new Date(notice.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
      </Text>
      {mark.error && <Text accessibilityRole="alert" className="text-danger">Không thể mở. Hãy thử lại.</Text>}
    </Card>
  );
}
