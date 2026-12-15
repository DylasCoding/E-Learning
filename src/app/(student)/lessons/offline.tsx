import { Offline } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { AlertTriangle, DownloadCloud, HardDrive, PlayCircle, Trash2, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Card, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type OfflineViewMode = 'offline' | 'downloading' | 'low_storage';

/**
 * F029 — Bài học đã tải (offline) (Đang ngoại tuyến · Rỗng · Đang tải Wi-Fi · Hết bộ nhớ)
 */
export default function OfflineLessonsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Offline />;
}
function DemoScreen() {
  const [mode, setMode] = useState<OfflineViewMode>('offline');
  const lessons = useMockDbStore((s) => s.lessons);
  const toggleLessonDownload = useMockDbStore((s) => s.toggleLessonDownload);
  const showToast = useToastStore((s) => s.show);

  const downloaded = lessons.filter((l) => l.downloaded);
  const totalMb = downloaded.reduce((sum, l) => sum + (l.sizeMb ?? 40), 0);

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Bài học đã tải (Offline)" subtitle={`${downloaded.length} bài · ${totalMb} MB`} />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 14 }}>
        <View className="flex-row gap-2">
          {(
            [
              { key: 'offline', label: 'Ngoại tuyến' },
              { key: 'downloading', label: 'Đang tải Wi-Fi' },
              { key: 'low_storage', label: 'Hết bộ nhớ' },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setMode(item.key)}
              className={cn(
                'flex-1 items-center rounded-[10px] py-2',
                mode === item.key ? 'bg-primary' : 'border border-border bg-surface'
              )}>
              <Text
                className={cn(
                  'text-[12px] font-semibold',
                  mode === item.key ? 'text-white' : 'text-ink-secondary'
                )}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {mode === 'offline' ? (
          <Card className="flex-row items-center gap-3 border-slate-300 bg-slate-100">
            <WifiOff size={18} color={NetHocColors.textPrimary} />
            <Text className="flex-1 text-[13px] font-medium text-ink-primary">
              Đang ngoại tuyến — bạn vẫn có thể mở các bài đã lưu bên dưới.
            </Text>
          </Card>
        ) : null}

        {mode === 'downloading' ? (
          <Card className="gap-2.5 border-primary/30 bg-primary-soft/30">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <DownloadCloud size={18} color={NetHocColors.primary} />
                <Text className="text-[14px] font-bold text-ink-primary">
                  Đang tải qua Wi-Fi · 68%
                </Text>
              </View>
              <Badge label="54 MB" tone="primary" />
            </View>
            <Text className="text-[12px] text-ink-secondary">
              Bài 04: Slide phân tích User Journey
            </Text>
            <View className="h-1.5 w-full overflow-hidden rounded-full bg-white">
              <View className="h-full w-2/3 rounded-full bg-primary" />
            </View>
          </Card>
        ) : null}

        {mode === 'low_storage' ? (
          <Card className="gap-2 border-danger/35 bg-danger-soft/50">
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={18} color={NetHocColors.error} />
              <Text className="text-[14px] font-bold text-danger">
                Bộ nhớ thiết bị gần đầy
              </Text>
            </View>
            <Text className="text-[12px] leading-[18px] text-ink-secondary">
              Hãy xóa bớt các bài học đã hoàn thành để giải phóng dung lượng cho bài mới.
            </Text>
          </Card>
        ) : null}

        <Card className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <HardDrive size={18} color={NetHocColors.primary} />
            <Text className="text-[13px] font-semibold text-ink-primary">Dung lượng đã dùng</Text>
          </View>
          <Text className="text-[13px] font-bold text-primary">{totalMb} MB / 2.0 GB</Text>
        </Card>

        {downloaded.length === 0 ? (
          <Card>
            <EmptyState
              icon={<DownloadCloud size={28} color={NetHocColors.primary} />}
              title="Chưa tải bài học nào"
              description="Tải bài giảng trong lớp học để xem mượt mà kể cả khi không có Internet."
              actionLabel="Đi tới danh sách bài học"
              onAction={() => router.replace(ROUTES.STUDENT_LESSONS.LIST)}
            />
          </Card>
        ) : (
          downloaded.map((lesson) => (
            <Card key={lesson.id} className="flex-row items-center gap-3">
              <Pressable
                onPress={() =>
                  router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: lesson.id } })
                }
                className="flex-1 flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                  <PlayCircle size={20} color={NetHocColors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-[14px] font-bold text-ink-primary">{lesson.title}</Text>
                  <Text className="text-[12px] text-ink-secondary">
                    {lesson.sizeMb ?? 45} MB · Sẵn sàng xem ngoại tuyến
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => {
                  toggleLessonDownload(lesson.id);
                  showToast('Đã xóa bài học khỏi bộ nhớ ngoại tuyến', 'info');
                }}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-[10px] bg-danger-soft/60">
                <Trash2 size={16} color={NetHocColors.error} />
              </Pressable>
            </Card>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
