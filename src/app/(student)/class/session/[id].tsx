import { Calendar, CheckCircle2, Clock, Link2, MapPin, Video } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { MOCK_SESSION_DETAIL, type ClassSessionDetail } from '@/features/classes';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

/**
 * F020 — Chi tiết buổi học (3 trạng thái: Sắp diễn ra · Đang diễn ra · Đã kết thúc)
 */
export default function SessionDetailScreen() {
  const [status, setStatus] = useState<ClassSessionDetail['status']>(MOCK_SESSION_DETAIL.status);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const statusMeta = {
    upcoming: { label: 'Sắp diễn ra · 09:41', tone: 'primary' as const },
    live: { label: 'Đang diễn ra · 18:10', tone: 'success' as const },
    ended: { label: 'Đã kết thúc · 19:35', tone: 'neutral' as const },
  }[status];

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Chi tiết buổi học" />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        {/* State switcher pill for testing all 3 Figma F020 frames */}
        <View className="flex-row rounded-[12px] border border-border bg-surface p-1">
          {(
            [
              { key: 'upcoming', label: 'Sắp diễn ra' },
              { key: 'live', label: 'Đang diễn ra' },
              { key: 'ended', label: 'Đã kết thúc' },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setStatus(item.key)}
              className={cn(
                'flex-1 items-center rounded-[10px] py-2',
                status === item.key ? 'bg-primary-soft' : 'bg-transparent'
              )}>
              <Text
                className={cn(
                  'text-[12px] font-semibold',
                  status === item.key ? 'text-primary' : 'text-ink-secondary'
                )}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Card className="gap-3">
          <Badge label={statusMeta.label} tone={statusMeta.tone} />
          <Text className="text-[20px] font-bold text-ink-primary">
            {MOCK_SESSION_DETAIL.title}
          </Text>
          <Text className="text-[13px] text-ink-secondary">
            {MOCK_SESSION_DETAIL.className} · {MOCK_SESSION_DETAIL.lecturerName}
          </Text>

          <View className="gap-2.5 border-t border-border pt-3">
            <View className="flex-row items-center gap-2.5">
              <Calendar size={16} color={NetHocColors.primary} />
              <Text className="text-[13px] text-ink-primary">{MOCK_SESSION_DETAIL.dateLabel}</Text>
            </View>
            <View className="flex-row items-center gap-2.5">
              <Clock size={16} color={NetHocColors.primary} />
              <Text className="text-[13px] text-ink-primary">{MOCK_SESSION_DETAIL.timeRange}</Text>
            </View>
            <View className="flex-row items-center gap-2.5">
              <MapPin size={16} color={NetHocColors.primary} />
              <Text className="text-[13px] text-ink-primary">{MOCK_SESSION_DETAIL.location}</Text>
            </View>
          </View>
        </Card>

        <Card className="gap-2">
          <Text className="text-[15px] font-bold text-ink-primary">Nội dung buổi học</Text>
          <Text className="text-[14px] leading-[21px] text-ink-secondary">
            {MOCK_SESSION_DETAIL.summary}
          </Text>
        </Card>

        {status === 'ended' ? (
          <Card className="flex-row items-center gap-3 border-success/40 bg-success-soft/50">
            <CheckCircle2 size={22} color={NetHocColors.success} />
            <View className="flex-1">
              <Text className="text-[14px] font-bold text-success">Đã ghi nhận có mặt</Text>
              <Text className="text-[12px] text-ink-secondary">
                Điểm danh tự động lúc 18:02 · Bản ghi buổi học sẵn sàng.
              </Text>
            </View>
          </Card>
        ) : null}

        <View className="gap-2.5 pt-2">
          {status === 'live' ? (
            <Button
              label="Tham gia buổi học trực tuyến ngay"
              leftIcon={<Video size={18} color={NetHocColors.white} />}
              onPress={() => showToast('Đang mở phòng học trực tuyến…', 'success')}
            />
          ) : status === 'upcoming' ? (
            <Button
              label="Đặt nhắc lịch trước 15 phút"
              onPress={() => showToast('Đã bật nhắc lịch trước 15 phút', 'success')}
            />
          ) : (
            <Button
              label="Xem lại bản ghi buổi học"
              onPress={() => showToast('Đang mở bản ghi buổi học 07', 'info')}
            />
          )}

          <Button
            label="Sao chép liên kết phòng học"
            variant="secondary"
            size="md"
            leftIcon={<Link2 size={18} color={NetHocColors.primary} />}
            onPress={() => showPreset('copy', 'Đã sao chép liên kết buổi học')}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
