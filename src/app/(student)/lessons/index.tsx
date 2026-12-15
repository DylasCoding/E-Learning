import { useClass, useClasses } from '@/features/classes/services';
import { PublishedClassLessons, type ClassLesson } from '@/features/lessons/components/ClassLessonsContent';
import { go, Hint, Result } from '@/components/layout/Resource';
import { useResource } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock, MoreVertical, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { BottomSheet, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { ClassLessonsContent } from '@/features/lessons';

/**
 * F023 — Bài học của lớp khớp từng chi tiết Figma (nodes 759:17523 & 759:17567)
 */
export default function LessonListScreen() {
  const { classId } = useLocalSearchParams<{ classId?: string }>();
  return <LessonCatalog key={classId} classId={classId ?? ''} />;
}

function LessonCatalog({ classId }: { classId: string }) {
  const demo = APP_CONFIG.useMockApi;
  const [skip, setSkip] = useState(0);
  const classes = useClasses('', 0, undefined, !demo && !classId);
  const selected = useClass(classId);
  const lessons = useResource<ClassLesson[]>('/classes/' + classId + '/lessons?skip=' + skip, !demo && !!classId, 30000);
  const report = useResource<{ rows: { completed: number; lessons: number }[] }>(
    '/classes/' + classId + '/report?take=1', !demo && !!classId,
  );
  const count = report.data?.rows[0];
  const [menuOpen, setMenuOpen] = useState(false);
  const [lockedMode, setLockedMode] = useState(false);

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
          onPress={() => setMenuOpen(true)}
          hitSlop={10}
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
            {demo ? 'Thiết kế giao diện UX01' : selected.data?.name ?? 'Bài học của lớp'}
          </Text>
          <Text className="text-[14px] text-ink-secondary">
            {demo ? 'ThS. Trần Quốc Bảo · 12 bài học' : selected.data && [
              selected.data.lecturer.fullName, count && count.lessons + ' bài học',
            ].filter(Boolean).join(' · ')}
          </Text>
        </View>

        {demo ? <ClassLessonsContent lockedMode={lockedMode} />
          : !classId ? <Result query={classes} empty="Chưa có lớp học">
            {(rows) => rows.map((c) => (
              <Button key={c.id} label={c.name} onPress={() => go(ROUTES.STUDENT_LESSONS.LIST, undefined, { classId: c.id }, true)} />
            ))}
          </Result> : <>
            <Result query={lessons} empty="Chưa có bài học">
              {(rows) => <PublishedClassLessons
                lessons={rows}
                completed={count?.completed ?? rows.filter((lesson) => lesson.progress[0]?.completed).length}
                total={count?.lessons ?? rows.length}
              />}
            </Result>
            {report.error && <Hint>Không thể tải tổng tiến độ. Hãy thử lại.</Hint>}
            {skip > 0 && <Button variant="ghost" label="Trang trước" onPress={() => setSkip(skip - 50)} />}
            {lessons.data?.length === 50 && <Button variant="ghost" label="Trang sau" onPress={() => setSkip(skip + 50)} />}
          </>}
      </ScrollView>

      <BottomSheet
        visible={menuOpen}
        title="Tùy chọn bài học"
        onClose={() => setMenuOpen(false)}>
        <View className="gap-2.5">
          <Button
            label="Bài học đã tải (Offline)"
            variant="secondary"
            size="md"
            leftIcon={<WifiOff size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setMenuOpen(false);
              router.push(ROUTES.STUDENT_LESSONS.OFFLINE);
            }}
          />
          {demo && <Button
            label={
              lockedMode
                ? 'Chế độ F023: Bài 08 đang mở (Mặc định)'
                : 'Chế độ F023: Bài 08 chưa mở (Hẹn giờ đăng)'
            }
            variant="secondary"
            size="md"
            leftIcon={<Clock size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setLockedMode((m) => !m);
              setMenuOpen(false);
            }}
          />}
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
