import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertCircle, RotateCcw } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { LessonCompleteModal } from '@/features/lessons';
import { LessonVideoPlayer } from '@/features/lessons/components/LessonVideoPlayer';
import { useMockDbStore } from '@/mocks';
import { api } from '@/services/api';
import { downloadFile, listFiles, type DownloadedFile } from '@/services/files';
import { cn } from '@/utils';

type LessonTab = 'desc' | 'notes' | 'qa' | 'docs';

interface LessonLink {
  id: string;
  kind: 'video' | 'reading' | 'pdf';
  title: string;
}
interface LessonDetail {
  id: string;
  title: string;
  content: string;
  chapter?: { title: string } | null;
  previous: LessonLink | null;
  next: LessonLink | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROUTE_BY_KIND = {
  video: ROUTES.STUDENT_LESSONS.VIDEO,
  reading: ROUTES.STUDENT_LESSONS.READING,
  pdf: ROUTES.STUDENT_LESSONS.PDF,
} as const;

/**
 * F024 — Video bài học. Downloads the lesson's MP4 from the API (kept in the app cache) and
 * plays it with expo-video; description and previous/next come from the lesson itself.
 */
export default function VideoLessonScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [activeTab, setActiveTab] = useState<LessonTab>('desc');
  const [completeOpen, setCompleteOpen] = useState(false);
  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [video, setVideo] = useState<DownloadedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const lessons = useMockDbStore((s) => s.lessons);
  const classes = useMockDbStore((s) => s.classes);
  const notes = useMockDbStore((s) => s.notes);
  const completeLesson = useMockDbStore((s) => s.completeLesson);

  // Screens built from the Figma mock pass ids like "les-2"; use the first real video lesson then.
  const lesson = useMemo(
    () =>
      lessons.find((l) => l.id === id) ??
      (id && UUID.test(id) ? undefined : lessons.find((l) => l.type === 'video')),
    [lessons, id]
  );
  const lessonId = lesson?.id ?? (id && UUID.test(id) ? id : undefined);
  const lessonNotes = notes.filter((n) => n.lessonId === lessonId);
  const cls = classes.find((c) => c.id === lesson?.classId);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (APP_CONFIG.useMockApi) throw new Error('Xem video cần kết nối backend (EXPO_PUBLIC_USE_MOCK_API=false).');
      if (!lessonId) throw new Error('Lớp học của bạn chưa có bài giảng video nào.');
      const [info, files] = await Promise.all([
        api.get<LessonDetail>(`/lessons/${lessonId}`),
        listFiles('lesson', lessonId),
      ]);
      if (cancelled) return;
      setDetail(info);
      const mp4 = files.find((f) => f.mime === 'video/mp4');
      if (!mp4) throw new Error('Bài giảng này chưa có video.');
      const file = await downloadFile(mp4.id, 'video/mp4');
      if (!cancelled) setVideo(file);
    })().catch((e: unknown) => {
      if (!cancelled) setError(e instanceof Error ? e.message : 'Không tải được video.');
    });
    return () => {
      cancelled = true;
    };
  }, [lessonId, attempt]);

  const title = detail?.title ?? lesson?.title ?? 'Bài giảng video';
  const chapter = detail?.chapter?.title ?? lesson?.chapterTitle;

  const openLesson = (target: LessonLink | null) => {
    if (!target) {
      router.replace(ROUTES.STUDENT_LESSONS.LIST);
      return;
    }
    router.replace({ pathname: ROUTE_BY_KIND[target.kind], params: { id: target.id } });
  };

  const handleMarkComplete = () => {
    if (lessonId) completeLesson(lessonId);
    setCompleteOpen(true);
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Borderless top bar matching Figma F024 */}
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <Text numberOfLines={1} className="flex-1 text-[16px] font-bold text-ink-primary">
          {cls?.name ?? 'Bài giảng'}
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {video ? (
          <LessonVideoPlayer uri={video.uri} />
        ) : (
          <View className="px-5">
            <View className="h-[210px] w-full items-center justify-center gap-3 overflow-hidden rounded-[8px] bg-[#0f172a] px-6">
              {error ? (
                <>
                  <AlertCircle size={30} color={NetHocColors.toastError} />
                  <Text className="text-center text-[13px] font-semibold text-white">{error}</Text>
                  <Button
                    label="Thử lại"
                    size="sm"
                    fullWidth={false}
                    leftIcon={<RotateCcw size={14} color={NetHocColors.white} />}
                    onPress={() => {
                      setError(null);
                      setAttempt((n) => n + 1);
                    }}
                  />
                </>
              ) : (
                <>
                  <ActivityIndicator size="large" color={NetHocColors.white} />
                  <Text className="text-[13px] text-white/85">Đang tải video…</Text>
                </>
              )}
            </View>
          </View>
        )}

        {/* Title & Prev/Next outline buttons matching Figma F024 */}
        <View className="gap-2 px-5">
          {chapter ? (
            <Text className="text-[12px] font-semibold uppercase tracking-[0.4px] text-primary">
              {chapter}
            </Text>
          ) : null}
          <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">{title}</Text>
          <Text className="text-[14px] text-ink-secondary">
            {[cls?.lecturerName, 'Video'].filter(Boolean).join(' · ')}
          </Text>
        </View>

        <View className="flex-row gap-3 px-5">
          <View className="flex-1">
            <Button
              label="← Bài trước"
              variant="outline"
              size="md"
              disabled={!detail?.previous}
              onPress={() => openLesson(detail?.previous ?? null)}
            />
          </View>
          <View className="flex-1">
            <Button
              label="Bài sau →"
              variant="outline"
              size="md"
              disabled={!detail?.next}
              onPress={() => openLesson(detail?.next ?? null)}
            />
          </View>
        </View>

        {/* 4 Underline Tabs matching Figma F024 */}
        <View className="flex-row border-b border-border px-5">
          {(
            [
              { key: 'desc', label: 'Mô tả' },
              { key: 'notes', label: 'Ghi chú' },
              { key: 'qa', label: 'Hỏi đáp' },
              { key: 'docs', label: 'Tài liệu' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setActiveTab(tab.key);
                  if (tab.key === 'notes' && lessonId) {
                    router.push({ pathname: ROUTES.STUDENT_LESSONS.NOTES, params: { id: lessonId } });
                  } else if (tab.key === 'docs') {
                    router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: lessonId ?? '' } });
                  } else if (tab.key === 'qa') {
                    router.push(ROUTES.SHARED.QA_LIST);
                  }
                }}
                className={cn(
                  'flex-1 items-center border-b-2 pb-3',
                  active ? 'border-primary' : 'border-transparent'
                )}>
                <Text
                  className={cn(
                    'text-[13px] font-semibold',
                    active ? 'text-primary' : 'text-ink-secondary'
                  )}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Description Card matching Figma F024 */}
        <View className="gap-4 px-5">
          <View className="gap-3 rounded-[20px] bg-surface p-5">
            <Text className="text-[17px] font-bold text-ink-primary">Nội dung bài học</Text>
            <Text className="text-[14px] leading-[22px] text-ink-secondary">
              {detail?.content || 'Đang tải mô tả…'}
            </Text>
            <Text className="text-[12px] font-medium text-primary">
              Ghi chú hiện có: {lessonNotes.length} mốc thời gian
            </Text>
          </View>

          <Button label="Hoàn thành bài học" onPress={handleMarkComplete} disabled={!lessonId} />
        </View>
      </ScrollView>

      <LessonCompleteModal
        visible={completeOpen}
        lessonTitle={title}
        onNextLesson={() => {
          setCompleteOpen(false);
          openLesson(detail?.next ?? null);
        }}
        onBackToList={() => {
          setCompleteOpen(false);
          router.replace(ROUTES.STUDENT_LESSONS.LIST);
        }}
      />
    </ScreenContainer>
  );
}
