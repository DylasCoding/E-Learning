import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Maximize2,
  MessageSquare,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { LessonCompleteModal } from '@/features/lessons';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type PlayerState = 'playing' | 'paused' | 'loading' | 'error';

/**
 * F024 — Video player – dọc (Đang phát · Đang tải · Tạm dừng · Lỗi thử lại)
 */
export default function VideoLessonScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [playerState, setPlayerState] = useState<PlayerState>('playing');
  const [completeOpen, setCompleteOpen] = useState(false);

  const lessons = useMockDbStore((s) => s.lessons);
  const notes = useMockDbStore((s) => s.notes);
  const completeLesson = useMockDbStore((s) => s.completeLesson);
  const showToast = useToastStore((s) => s.show);

  const lesson = lessons.find((l) => l.id === id) ?? lessons[1] ?? lessons[0];
  const lessonNotes = notes.filter((n) => n.lessonId === lesson.id);

  const handleMarkComplete = () => {
    completeLesson(lesson.id);
    setCompleteOpen(true);
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Video bài giảng"
        subtitle={lesson.chapterTitle}
        rightSlot={
          <Badge
            label={lesson.status === 'completed' ? 'Đã học' : 'Đang học'}
            tone={lesson.status === 'completed' ? 'success' : 'primary'}
          />
        }
      />

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Video Viewport matching F024 4 states */}
        <View className="relative aspect-video w-full items-center justify-center bg-[#0f172a]">
          {playerState === 'loading' ? (
            <View className="items-center gap-2.5">
              <ActivityIndicator size="large" color={NetHocColors.white} />
              <Text className="text-[13px] font-medium text-white/85">Đang tải video bài giảng…</Text>
            </View>
          ) : playerState === 'error' ? (
            <View className="items-center gap-3 px-6">
              <AlertCircle size={32} color={NetHocColors.toastError} />
              <Text className="text-center text-[14px] font-semibold text-white">
                Không thể phát video. Kiểm tra kết nối mạng.
              </Text>
              <Button
                label="Thử tải lại"
                size="sm"
                fullWidth={false}
                leftIcon={<RotateCcw size={15} color={NetHocColors.white} />}
                onPress={() => setPlayerState('playing')}
              />
            </View>
          ) : (
            <>
              <Pressable
                onPress={() =>
                  setPlayerState((prev) => (prev === 'playing' ? 'paused' : 'playing'))
                }
                className="h-16 w-16 items-center justify-center rounded-full bg-white/20 active:bg-white/30">
                {playerState === 'playing' ? (
                  <Pause size={30} color={NetHocColors.white} />
                ) : (
                  <Play size={30} color={NetHocColors.white} />
                )}
              </Pressable>

              <Text className="mt-3 text-[12px] font-medium text-white/80">
                {playerState === 'playing' ? 'Đang phát · 1.0x · HD' : 'Đang tạm dừng tại 01:40'}
              </Text>

              {/* Bottom scrubber + fullscreen button */}
              <View className="absolute bottom-3 left-4 right-4 gap-2">
                <View className="h-1 w-full overflow-hidden rounded-full bg-white/25">
                  <View className="h-full w-1/3 rounded-full bg-primary" />
                </View>
                <View className="flex-row items-center justify-between">
                  <Text className="text-[11px] font-semibold text-white">01:40 / 09:00</Text>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_LESSONS.VIDEO_LANDSCAPE,
                        params: { id: lesson.id },
                      })
                    }
                    className="flex-row items-center gap-1 rounded-md bg-white/15 px-2 py-1">
                    <Maximize2 size={14} color={NetHocColors.white} />
                    <Text className="text-[11px] font-semibold text-white">Xoay ngang</Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}
        </View>

        <View className="gap-4 px-5 pt-4">
          {/* Quick state switcher for demoing all 4 F024 states */}
          <View className="flex-row flex-wrap gap-2">
            {(
              [
                { key: 'playing', label: 'Đang phát' },
                { key: 'paused', label: 'Tạm dừng' },
                { key: 'loading', label: 'Đang tải' },
                { key: 'error', label: 'Lỗi mạng' },
              ] as const
            ).map((s) => (
              <Pressable
                key={s.key}
                onPress={() => setPlayerState(s.key)}
                className={cn(
                  'rounded-full px-3 py-1',
                  playerState === s.key ? 'bg-primary' : 'border border-border bg-surface'
                )}>
                <Text
                  className={cn(
                    'text-[11px] font-semibold',
                    playerState === s.key ? 'text-white' : 'text-ink-secondary'
                  )}>
                  {s.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="gap-1">
            <Text className="text-[19px] font-bold text-ink-primary">{lesson.title}</Text>
            <Text className="text-[13px] leading-[20px] text-ink-secondary">
              Tìm hiểu cách xây dựng hệ thống component có biến thể (variants) nhất quán giữa Figma
              và React Native.
            </Text>
          </View>

          {/* Connected rows matching F024 prototype links */}
          <Card padded={false} className="overflow-hidden">
            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.STUDENT_LESSONS.NOTES, params: { id: lesson.id } })
              }
              className="flex-row items-center gap-3 p-4 active:bg-slate-50">
              <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-primary-soft">
                <NotebookPen size={18} color={NetHocColors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-semibold text-ink-primary">
                  Ghi chú cá nhân ({lessonNotes.length})
                </Text>
                <Text className="text-[12px] text-ink-secondary">
                  Lưu ghi chú gắn trực tiếp mốc thời gian 01:40
                </Text>
              </View>
            </Pressable>

            <View className="h-px bg-border" />

            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: 'les-4' } })
              }
              className="flex-row items-center gap-3 p-4 active:bg-slate-50">
              <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-warning-soft">
                <FileText size={18} color={NetHocColors.warning} />
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-semibold text-ink-primary">
                  Tài liệu PDF / Slide bài giảng
                </Text>
                <Text className="text-[12px] text-ink-secondary">12 trang · Xem trực tiếp</Text>
              </View>
            </Pressable>

            <View className="h-px bg-border" />

            <Pressable
              onPress={() => showToast('Hỏi đáp bài học (F090) sẽ mở ở Phase 8', 'info')}
              className="flex-row items-center gap-3 p-4 active:bg-slate-50">
              <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-success-soft">
                <MessageSquare size={18} color={NetHocColors.success} />
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-semibold text-ink-primary">
                  Hỏi đáp bài học (Q&A)
                </Text>
                <Text className="text-[12px] text-ink-secondary">
                  Trao đổi trực tiếp với giảng viên & bạn cùng lớp
                </Text>
              </View>
            </Pressable>
          </Card>

          <View className="flex-row gap-3 pt-1">
            <View className="flex-1">
              <Button
                label="Bài tiếp (Đọc)"
                variant="secondary"
                size="md"
                onPress={() =>
                  router.push({
                    pathname: ROUTES.STUDENT_LESSONS.READING,
                    params: { id: 'les-3' },
                  })
                }
              />
            </View>
            <View className="flex-1">
              <Button
                label="Hoàn thành bài"
                size="md"
                leftIcon={<CheckCircle2 size={17} color={NetHocColors.white} />}
                onPress={handleMarkComplete}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      <LessonCompleteModal
        visible={completeOpen}
        lessonTitle={lesson.title}
        onNextLesson={() => {
          setCompleteOpen(false);
          router.replace({ pathname: ROUTES.STUDENT_LESSONS.READING, params: { id: 'les-3' } });
        }}
        onBackToList={() => {
          setCompleteOpen(false);
          router.replace(ROUTES.STUDENT_LESSONS.LIST);
        }}
      />
    </ScreenContainer>
  );
}
