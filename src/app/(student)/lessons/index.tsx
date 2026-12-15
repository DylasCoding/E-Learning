import { useClass, useClasses } from '@/features/classes/services';
import {
  PublishedClassLessons,
  type ClassLesson,
} from '@/features/lessons/components/ClassLessonsContent';
import { go, Hint, Result } from '@/components/layout/Resource';
import { useResource } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { ClassHeader, StudentClassTabs } from '@/features/classes/components/StudentBoard';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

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
  const lessons = useResource<{ rows: ClassLesson[]; total: number; completed: number }>(
    '/classes/' + classId + '/lessons?outline=true&skip=' + skip,
    !demo && !!classId,
    30000,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [lockedMode, setLockedMode] = useState(false);

  return (
    <ScreenContainer className="bg-background">
      <ClassHeader title="Bài học của lớp" options={() => setMenuOpen(true)} />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 32,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-5">
          <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">
            {demo ? 'Thiết kế giao diện UX01' : (selected.data?.name ?? 'Bài học của lớp')}
          </Text>
          <Text className="text-[14px] leading-5 text-ink-secondary">
            {demo
              ? 'ThS. Trần Quốc Bảo · 12 bài học'
              : selected.data &&
                [
                  'GV ' + selected.data.lecturer.fullName,
                  lessons.data && lessons.data.total + ' bài học',
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </Text>
        </View>

        {demo ? (
          <ClassLessonsContent lockedMode={lockedMode} />
        ) : !classId ? (
          <Result query={classes} empty="Chưa có lớp học">
            {(rows) =>
              rows.map((c) => (
                <Button
                  key={c.id}
                  label={c.name}
                  onPress={() =>
                    go(ROUTES.STUDENT_LESSONS.LIST, undefined, { classId: c.id }, true)
                  }
                />
              ))
            }
          </Result>
        ) : (
          <>
            <Result query={lessons}>
              {({ rows, completed, total }) =>
                rows.length ? (
                  <PublishedClassLessons lessons={rows} completed={completed} total={total} />
                ) : (
                  <Hint>Chưa có bài học</Hint>
                )
              }
            </Result>
            {skip > 0 && (
              <Button variant="ghost" label="Trang trước" onPress={() => setSkip(skip - 50)} />
            )}
            {lessons.data && lessons.data.total > skip + 50 && (
              <Button variant="ghost" label="Trang sau" onPress={() => setSkip(skip + 50)} />
            )}
          </>
        )}
      </ScrollView>

      <StudentClassTabs />
      <BottomSheet visible={menuOpen} title="Tùy chọn bài học" onClose={() => setMenuOpen(false)}>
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
          {demo && (
            <Button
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
            />
          )}
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
