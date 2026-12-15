import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Check, ChevronDown, ChevronUp, Clock, Lock, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { go } from '@/components/layout/Resource';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type LessonRow = {
  id: string;
  num: string;
  title: string;
  meta: string;
  state: 'completed' | 'in_progress' | 'locked' | 'unlocked';
  type: 'video' | 'reading' | 'pdf';
};

export type ClassLesson =
  | {
      unlockAt: string;
      chapter: { id: string };
      order: number;
      progress: [];
    }
  | {
      id: string;
      title: string;
      kind: LessonRow['type'];
      order: number;
      chapter: { id: string; title: string };
      progress: { completed: boolean; seconds: number }[];
    };

export interface ClassLessonsContentProps {
  lockedMode?: boolean;
}

/**
 * Exact Figma F023 lesson list content (shared between F023 screen & F016 "Bài học" tab).
 * Matches nodes 759:17523 (default) and 759:17567 (scheduled locked lesson 08).
 */
export function ClassLessonsContent({ lockedMode = false }: ClassLessonsContentProps) {
  const [ch1Open, setCh1Open] = useState(false);
  const [ch2Open, setCh2Open] = useState(true);
  const [ch3Open, setCh3Open] = useState(false);

  const showPreset = useToastStore((s) => s.showPreset);

  const chapter2Lessons = [
    {
      id: 'les-1',
      num: '06',
      title: 'Thấu cảm với người dùng',
      meta: '10 phút · Đã học',
      state: 'completed' as const,
      type: 'video' as const,
    },
    {
      id: 'les-2',
      num: '07',
      title: 'Tư duy thiết kế',
      meta: 'Video · 12 phút · Đang học',
      state: 'in_progress' as const,
      type: 'video' as const,
    },
    {
      id: 'les-3',
      num: '08',
      title: 'Xác định vấn đề',
      meta: lockedMode ? 'Mở lúc 08:00 · 16/10/2026' : 'Bài đọc · 8 phút',
      state: lockedMode ? ('locked' as const) : ('unlocked' as const),
      type: 'reading' as const,
    },
    {
      id: 'les-4',
      num: '09',
      title: 'Quy trình thiết kế',
      meta: 'PDF · 12 trang',
      state: 'unlocked' as const,
      type: 'pdf' as const,
    },
  ];

  const handleOpenLesson = (item: (typeof chapter2Lessons)[number]) => {
    if (item.state === 'locked') {
      showPreset('lock', 'Bài 08 sẽ mở lúc 08:00 ngày 16/10');
      return;
    }
    if (item.type === 'video') {
      router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: item.id } });
    } else if (item.type === 'reading') {
      router.push({ pathname: ROUTES.STUDENT_LESSONS.READING, params: { id: item.id } });
    } else {
      router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: item.id } });
    }
  };

  return (
    <View className="gap-5">
      {/* Soft blue progress card matching Figma F023 */}
      <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-[13px] font-medium text-ink-secondary">Đã học 6 / 24 bài</Text>
            <Text className="text-[13px] font-bold text-primary">25%</Text>
          </View>
          <View className="h-[6px] w-full overflow-hidden rounded-full bg-white">
            <View className="h-full w-1/4 rounded-full bg-primary" />
          </View>
        </View>

        <Button
          label="Học tiếp · Bài 07 →"
          onPress={() =>
            router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: 'les-2' } })
          }
        />
      </View>

      {/* Chapter 1 completed white card */}
      <Pressable
        onPress={() => setCh1Open((o) => !o)}
        className="gap-2 rounded-[20px] bg-surface p-5"
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-[17px] font-bold text-ink-primary">Chương 1 · Nền tảng UI/UX</Text>
          <View className="flex-row items-center gap-1">
            <Text className="text-[13px] font-bold text-primary">6/6</Text>
            {ch1Open ? (
              <ChevronUp size={16} color={NetHocColors.primary} />
            ) : (
              <ChevronDown size={16} color={NetHocColors.primary} />
            )}
          </View>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Check size={14} color={NetHocColors.textSecondary} />
          <Text className="text-[13px] text-ink-secondary">Bạn đã học toàn bộ chương này.</Text>
        </View>
        {ch1Open ? (
          <View className="mt-1 gap-1.5 border-t border-border pt-2.5">
            {['01 · Tổng quan UI/UX', '02 · Hệ thống lưới 8pt', '03 · Màu sắc & Typography'].map(
              (t) => (
                <Text key={t} className="text-[12px] text-ink-secondary">
                  ✓ {t}
                </Text>
              ),
            )}
          </View>
        ) : null}
      </Pressable>

      {/* Chapter 2 active section */}
      <View className="gap-2.5">
        <Pressable
          onPress={() => setCh2Open((o) => !o)}
          className="flex-row items-center justify-between py-1"
        >
          <Text className="text-[18px] font-bold text-ink-primary">Chương 2 · Tư duy thiết kế</Text>
          {ch2Open ? (
            <ChevronUp size={18} color={NetHocColors.primary} />
          ) : (
            <ChevronDown size={18} color={NetHocColors.primary} />
          )}
        </Pressable>

        {ch2Open ? (
          <View className="gap-2">
            {chapter2Lessons.map((item) => {
              return (
                <View key={item.id} className="gap-2">
                  <ClassLessonRow item={item} open={() => handleOpenLesson(item)} />
                  {item.state === 'locked' && (
                    <View className="mx-2 rounded-[14px] border border-primary/20 bg-primary-soft/50 px-4 py-3">
                      <Text className="text-[12px] font-bold text-primary">
                        Giảng viên hẹn giờ đăng
                      </Text>
                      <Text className="mt-0.5 text-[12px] text-ink-secondary">
                        Bài 08 chưa mở. Bạn sẽ nhận thông báo lúc 08:00 ngày 16/10.
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* Chapter 3 collapsed white card matching Figma F023 */}
      <Pressable
        onPress={() => setCh3Open((o) => !o)}
        className="gap-1.5 rounded-[20px] bg-surface p-5"
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-[17px] font-bold text-ink-primary">
            Chương 3 · Tạo mẫu và kiểm thử
          </Text>
          {ch3Open ? (
            <ChevronUp size={18} color={NetHocColors.primary} />
          ) : (
            <ChevronDown size={18} color={NetHocColors.primary} />
          )}
        </View>
        <Text className="text-[13px] text-ink-secondary">8 bài học · 0 bài đã học</Text>
        {ch3Open ? (
          <Text className="pt-1 text-[12px] text-ink-secondary">
            Mở khóa sau khi hoàn thành Chương 2.
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}

function ClassLessonRow({ item, open }: { item: LessonRow; open: () => void }) {
  const isCurrent = item.state === 'in_progress';
  const isDone = item.state === 'completed';
  const isLocked = item.state === 'locked';

  return (
    <Pressable
      onPress={open}
      className={cn(
        'flex-row items-center gap-3 rounded-[16px] py-[14px] active:opacity-85',
        isCurrent ? 'bg-primary-soft' : 'bg-transparent',
      )}
    >
      <Text className="w-10 text-[24px] font-medium text-ink-secondary">{item.num}</Text>

      <View className="flex-1 gap-1">
        <Text className="text-[14px] font-medium leading-5 text-ink-primary">{item.title}</Text>
        <View className="flex-row items-center gap-1.5">
          <Clock size={12} color={NetHocColors.textMuted} />
          <Text
            className={cn(
              'text-[12px] font-medium',
              isDone ? 'text-primary' : 'text-ink-secondary',
            )}
          >
            {item.meta}
          </Text>
          {isDone ? (
            <View className="h-4 w-4 items-center justify-center rounded-full bg-primary">
              <Check size={10} color={NetHocColors.white} strokeWidth={3} />
            </View>
          ) : null}
        </View>
      </View>

      {/* Exact right circle button matching Figma F023 */}
      <View
        className={cn(
          'h-11 w-11 items-center justify-center rounded-full',
          isLocked ? 'bg-primary-soft' : 'bg-primary',
        )}
      >
        {isLocked ? (
          <Lock size={20} color={NetHocColors.primary} />
        ) : isCurrent ? (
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
}

export function PublishedClassLessons({
  lessons,
  completed,
  total,
}: {
  lessons: ClassLesson[];
  completed: number;
  total: number;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const chapters = new Map<string, { title: string; list: LessonRow[] }>();
  for (const lesson of lessons) {
    const key = lesson.chapter.id;
    const locked = 'unlockAt' in lesson;
    const chapter = chapters.get(key) ?? { title: '', list: [] };
    if (locked) {
      const when = new Date(lesson.unlockAt);
      const options = { timeZone: 'Asia/Ho_Chi_Minh' };
      chapter.list.push({
        id: 'scheduled-' + key + '-' + chapter.list.length,
        num: String(lesson.order).padStart(2, '0'),
        type: 'reading',
        title: 'Bài học chưa mở',
        meta:
          'Mở lúc ' +
          when.toLocaleTimeString('vi-VN', { ...options, hour: '2-digit', minute: '2-digit' }) +
          ' · ' +
          when.toLocaleDateString('vi-VN', options),
        state: 'locked',
      });
      chapters.set(key, chapter);
      continue;
    }
    chapter.title = lesson.chapter.title;
    const progress = lesson.progress[0];
    const kind = { video: 'Video', reading: 'Bài đọc', pdf: 'PDF' }[lesson.kind];
    chapter.list.push({
      id: lesson.id,
      num: String(lesson.order).padStart(2, '0'),
      type: lesson.kind,
      title: lesson.title,
      meta: [kind, progress?.completed ? 'Đã học' : progress?.seconds ? 'Đang học' : '']
        .filter(Boolean)
        .join(' · '),
      state: progress?.completed ? 'completed' : progress?.seconds ? 'in_progress' : 'unlocked',
    });
    chapters.set(key, chapter);
  }
  const next = [...chapters.values()]
    .flatMap((c) => c.list)
    .find((l) => l.state !== 'completed' && l.state !== 'locked');
  const percent = total ? Math.round((100 * completed) / total) : 0;
  const open = (lesson: LessonRow) =>
    lesson.state === 'locked'
      ? useToastStore.getState().show('Bài ' + lesson.num + ' · ' + lesson.meta, 'info')
      : go(
          lesson.type === 'video'
            ? ROUTES.STUDENT_LESSONS.VIDEO
            : lesson.type === 'pdf'
              ? ROUTES.STUDENT_LESSONS.PDF
              : ROUTES.STUDENT_LESSONS.READING,
          lesson.id,
        );
  return (
    <View className="gap-5">
      <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-[13px] font-medium text-ink-secondary">
              Đã học {completed} / {total} bài
            </Text>
            <Text className="text-[13px] font-bold text-primary">{percent}%</Text>
          </View>
          <View className="h-[6px] w-full overflow-hidden rounded-full bg-white">
            <View className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </View>
        </View>
        {next && (
          <Button
            textClassName="font-normal"
            label={`Học tiếp · Bài ${next.num} →`}
            onPress={() => open(next)}
          />
        )}
      </View>
      {[...chapters].map(([id, { title, list }]) => {
        const done = list.every((item) => item.state === 'completed');
        const closed = collapsed[id] ?? (done && chapters.size > 1 && list.length > 1);
        return (
          <View key={id} className={done ? 'gap-3 rounded-[20px] bg-surface p-4' : 'gap-5'}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: !closed }}
              onPress={() => setCollapsed((previous) => ({ ...previous, [id]: !closed }))}
              className="flex-row items-center justify-between gap-2"
            >
              <Text className="flex-1 text-[18px] font-semibold leading-[22px] text-ink-primary">
                {title || 'Bài học sắp mở'}
              </Text>
              {done && (
                <Text className="text-[12px] text-primary">
                  {list.length}/{list.length}
                </Text>
              )}
              {closed ? (
                <ChevronDown size={18} color={NetHocColors.primary} />
              ) : (
                <ChevronUp size={18} color={NetHocColors.primary} />
              )}
            </Pressable>
            {done && closed && (
              <Text className="text-[12px] text-ink-secondary">
                ✓ Bạn đã học toàn bộ chương này.
              </Text>
            )}
            {!closed &&
              list.map((item) => (
                <ClassLessonRow key={item.id} item={item} open={() => open(item)} />
              ))}
          </View>
        );
      })}
    </View>
  );
}
