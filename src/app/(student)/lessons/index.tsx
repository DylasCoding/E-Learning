import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Check, ChevronUp, Clock, Lock, MoreVertical, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore, type MockLesson } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

/**
 * F023 — Bài học của lớp khớp từng chi tiết Figma node 759:17523
 */
export default function LessonListScreen() {
  const [ch1Open, setCh1Open] = useState(false);
  const lessons = useMockDbStore((s) => s.lessons);
  const showPreset = useToastStore((s) => s.showPreset);

  const completedCount = lessons.filter((l) => l.status === 'completed').length;
  const pct = Math.max(25, Math.round((completedCount / Math.max(1, lessons.length)) * 100));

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
      {/* Borderless top header matching Figma F023 */}
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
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
          <Text className="text-[16px] font-bold text-ink-primary">Bài học của lớp</Text>
        </View>

        <Pressable
          onPress={() => router.push(ROUTES.STUDENT_LESSONS.OFFLINE)}
          hitSlop={8}
          className="h-9 w-9 items-center justify-center">
          <MoreVertical size={20} color={NetHocColors.textMuted} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: 32, gap: 18 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1.5">
          <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
            Thiết kế UI/UX căn bản
          </Text>
          <Text className="text-[14px] text-ink-secondary">GV Lý Quỳnh Trân · 24 bài học</Text>
        </View>

        {/* Soft blue progress card matching Figma F023 */}
        <View className="gap-3.5 rounded-[20px] bg-primary-soft p-4">
          <View className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] font-medium text-ink-secondary">
                Đã học {completedCount + 5} / 24 bài
              </Text>
              <Text className="text-[13px] font-bold text-primary">{pct}%</Text>
            </View>
            <View className="h-[6px] w-full overflow-hidden rounded-full bg-white">
              <View className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
            </View>
          </View>

          <Button
            label="Học tiếp · Bài 07 →"
            onPress={() =>
              router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: 'les-2' } })
            }
          />
        </View>

        {/* Chapter 1 completed card */}
        <Pressable
          onPress={() => setCh1Open((o) => !o)}
          className="gap-2 rounded-[20px] bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-[17px] font-bold text-ink-primary">Chương 1 · Nền tảng UI/UX</Text>
            <View className="flex-row items-center gap-1">
              <Text className="text-[13px] font-bold text-primary">6/6</Text>
              <ChevronUp size={16} color={NetHocColors.primary} />
            </View>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Check size={14} color={NetHocColors.textSecondary} />
            <Text className="text-[13px] text-ink-secondary">Bạn đã học toàn bộ chương này.</Text>
          </View>
          {ch1Open ? (
            <Text className="pt-1 text-[12px] text-primary">
              Đã hoàn thành 6 bài học nền tảng (01 → 05).
            </Text>
          ) : null}
        </Pressable>

        {/* Chapter 2 active lesson list matching Figma F023 */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-[18px] font-bold text-ink-primary">
              Chương 2 · Tư duy thiết kế
            </Text>
            <ChevronUp size={18} color={NetHocColors.primary} />
          </View>

          {lessons.map((lesson, idx) => {
            const num = String(idx + 6).padStart(2, '0');
            const isCurrent = lesson.status === 'in_progress';
            const isDone = lesson.status === 'completed';
            const isLocked = lesson.status === 'locked';
            const mins = Math.max(5, Math.round(lesson.durationSeconds / 60));

            return (
              <Pressable
                key={lesson.id}
                onPress={() => openLesson(lesson)}
                className={cn(
                  'flex-row items-center gap-4 rounded-[18px] px-4 py-4 active:opacity-85',
                  isCurrent ? 'bg-primary-soft' : 'bg-transparent'
                )}>
                <Text className="w-10 text-[24px] font-semibold text-ink-secondary">{num}</Text>

                <View className="flex-1 gap-1">
                  <Text className="text-[15px] font-bold text-ink-primary" numberOfLines={2}>
                    {lesson.title.replace(/^Bài \d+:\s*/i, '')}
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    <Clock size={12} color={NetHocColors.textMuted} />
                    <Text
                      className={cn(
                        'text-[12px] font-medium',
                        isDone ? 'text-primary' : 'text-ink-secondary'
                      )}>
                      {isDone
                        ? `${mins} phút · Đã học`
                        : isCurrent
                          ? `Video · ${mins} phút · Đang học`
                          : isLocked
                            ? `Mở ${lesson.unlockAtLabel}`
                            : `${lesson.type === 'reading' ? 'Bài đọc' : 'PDF / Slide'} · ${mins} phút`}
                    </Text>
                    {isDone ? (
                      <View className="h-4 w-4 items-center justify-center rounded-full bg-primary">
                        <Check size={10} color={NetHocColors.white} strokeWidth={3} />
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* Big solid blue circle icon matching Figma F023 */}
                <View
                  className={cn(
                    'h-12 w-12 items-center justify-center rounded-full',
                    isLocked ? 'bg-slate-300' : 'bg-primary'
                  )}>
                  {isLocked ? (
                    <Lock size={20} color={NetHocColors.white} />
                  ) : lesson.type === 'video' && isCurrent ? (
                    <Play size={20} color={NetHocColors.white} />
                  ) : (
                    <Image
                      source={require('@/assets/figma/brand-book-white.svg')}
                      style={{ width: 22, height: 22 }}
                      contentFit="contain"
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
