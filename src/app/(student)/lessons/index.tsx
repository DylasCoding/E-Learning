import { router } from 'expo-router';
import {
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  PlayCircle,
  WifiOff,
} from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore, type MockLesson } from '@/mocks';
import { useToastStore } from '@/store';
import { formatDuration } from '@/utils';

/**
 * F023 — Danh sách bài học (Chương và bài học · Bài chưa mở hẹn giờ)
 */
export default function LessonListScreen() {
  const lessons = useMockDbStore((s) => s.lessons);
  const toggleLessonDownload = useMockDbStore((s) => s.toggleLessonDownload);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const chapters = Array.from(new Set(lessons.map((l) => l.chapterTitle)));
  const completedCount = lessons.filter((l) => l.status === 'completed').length;
  const downloadedCount = lessons.filter((l) => l.downloaded).length;

  const openLesson = (lesson: MockLesson) => {
    if (lesson.status === 'locked') {
      showPreset(
        'lock',
        `Bài 0${lesson.order} sẽ mở lúc ${lesson.unlockAtLabel ?? '08:00 ngày 16/10'}`
      );
      return;
    }
    if (lesson.type === 'video') {
      router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: lesson.id } });
    } else if (lesson.type === 'reading') {
      router.push({ pathname: ROUTES.STUDENT_LESSONS.READING, params: { id: lesson.id } });
    } else {
      router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: lesson.id } });
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Danh sách bài học"
        subtitle={`Hoàn thành ${completedCount}/${lessons.length} bài`}
        rightSlot={
          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_LESSONS.OFFLINE)}
            className="flex-row items-center gap-1.5 rounded-[10px] bg-primary-soft px-2.5 py-1.5">
            <WifiOff size={15} color={NetHocColors.primary} />
            <Text className="text-[12px] font-semibold text-primary">
              Đã tải ({downloadedCount})
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 18 }}>
        <Card className="gap-3 bg-primary border-primary">
          <Text className="text-[12px] font-semibold text-white/80">ĐANG HỌC DỞ</Text>
          <Text className="text-[17px] font-bold text-white">
            Bài 02: Thiết kế Component & Variants
          </Text>
          <Button
            label="Tiếp tục xem video"
            variant="secondary"
            size="md"
            onPress={() =>
              router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: 'les-2' } })
            }
          />
        </Card>

        {chapters.map((chapter) => (
          <View key={chapter} className="gap-2.5">
            <Text className="text-[14px] font-bold text-ink-primary">{chapter}</Text>

            {lessons
              .filter((l) => l.chapterTitle === chapter)
              .map((lesson) => {
                const isLocked = lesson.status === 'locked';
                const isDone = lesson.status === 'completed';

                return (
                  <Card
                    key={lesson.id}
                    onPress={() => openLesson(lesson)}
                    className={
                      isLocked
                        ? 'flex-row items-center gap-3 opacity-70'
                        : 'flex-row items-center gap-3'
                    }>
                    <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                      {isLocked ? (
                        <Lock size={20} color={NetHocColors.textSecondary} />
                      ) : isDone ? (
                        <CheckCircle2 size={20} color={NetHocColors.success} />
                      ) : lesson.type === 'video' ? (
                        <PlayCircle size={20} color={NetHocColors.primary} />
                      ) : lesson.type === 'reading' ? (
                        <BookOpen size={20} color={NetHocColors.primary} />
                      ) : (
                        <FileText size={20} color={NetHocColors.primary} />
                      )}
                    </View>

                    <View className="flex-1 gap-1">
                      <Text className="text-[14px] font-bold text-ink-primary">{lesson.title}</Text>
                      <View className="flex-row items-center gap-2">
                        <Text className="text-[12px] text-ink-secondary">
                          {lesson.type === 'video'
                            ? 'Video'
                            : lesson.type === 'reading'
                              ? 'Bài đọc'
                              : 'PDF / Slide'}{' '}
                          · {formatDuration(lesson.durationSeconds)}
                        </Text>
                        {isLocked ? (
                          <Badge label={`Mở ${lesson.unlockAtLabel}`} tone="neutral" />
                        ) : lesson.status === 'in_progress' ? (
                          <Badge label="Đang học" tone="primary" />
                        ) : null}
                      </View>
                    </View>

                    {!isLocked ? (
                      <Pressable
                        onPress={() => {
                          toggleLessonDownload(lesson.id);
                          showToast(
                            lesson.downloaded
                              ? 'Đã gỡ bài học khỏi danh sách ngoại tuyến'
                              : 'Đã tải bài học để xem ngoại tuyến',
                            'success'
                          );
                        }}
                        hitSlop={8}
                        className="h-9 w-9 items-center justify-center rounded-[10px] bg-background">
                        <Download
                          size={17}
                          color={lesson.downloaded ? NetHocColors.success : NetHocColors.textSecondary}
                        />
                      </Pressable>
                    ) : null}
                  </Card>
                );
              })}
          </View>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}
