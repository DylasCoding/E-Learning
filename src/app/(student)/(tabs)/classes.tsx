import { router } from 'expo-router';
import { Archive, BookOpen, ChevronRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { cn } from '@/utils';

/**
 * F014 — Danh sách lớp của tôi (Đang học · Đã lưu trữ · Rỗng)
 */
export default function StudentClassesScreen() {
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const classes = useMockDbStore((s) => s.classes);
  const assignments = useMockDbStore((s) => s.assignments);

  const activeClasses = classes.filter(
    (c) => c.status === 'active' && c.enrollmentStatus === 'joined'
  );
  const archivedClasses = classes.filter(
    (c) => c.status === 'archived' && c.enrollmentStatus === 'joined'
  );

  const visibleClasses = tab === 'active' ? activeClasses : archivedClasses;

  return (
    <ScreenContainer className="bg-background">
      <View className="border-b border-border bg-surface px-5 pb-4 pt-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-[22px] font-bold text-ink-primary">Lớp của tôi</Text>
            <Text className="mt-0.5 text-[13px] text-ink-secondary">
              {activeClasses.length} lớp đang học · Học kỳ I
            </Text>
          </View>

          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN)}
            className="flex-row items-center gap-1.5 rounded-[12px] bg-primary px-3.5 py-2.5 active:bg-primary-dark">
            <Plus size={16} color={NetHocColors.white} />
            <Text className="text-[13px] font-semibold text-white">Tham gia lớp</Text>
          </Pressable>
        </View>

        <View className="mt-4 flex-row rounded-[12px] bg-background p-1">
          <Pressable
            onPress={() => setTab('active')}
            className={cn(
              'flex-1 items-center rounded-[10px] py-2',
              tab === 'active' ? 'bg-surface' : 'bg-transparent'
            )}>
            <Text
              className={cn(
                'text-[13px] font-semibold',
                tab === 'active' ? 'text-primary' : 'text-ink-secondary'
              )}>
              Đang học ({activeClasses.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setTab('archived')}
            className={cn(
              'flex-1 items-center rounded-[10px] py-2',
              tab === 'archived' ? 'bg-surface' : 'bg-transparent'
            )}>
            <Text
              className={cn(
                'text-[13px] font-semibold',
                tab === 'archived' ? 'text-primary' : 'text-ink-secondary'
              )}>
              Đã lưu trữ ({archivedClasses.length})
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 28, gap: 12 }}
        showsVerticalScrollIndicator={false}>
        {visibleClasses.length === 0 ? (
          <Card className="mt-2">
            <EmptyState
              icon={
                tab === 'active' ? (
                  <BookOpen size={28} color={NetHocColors.primary} />
                ) : (
                  <Archive size={28} color={NetHocColors.primary} />
                )
              }
              title={tab === 'active' ? 'Chưa có lớp học nào' : 'Chưa có lớp đã lưu trữ'}
              description={
                tab === 'active'
                  ? 'Nhập mã lớp từ giảng viên để tham gia và theo dõi bài giảng.'
                  : 'Các lớp đã kết thúc học kỳ sẽ xuất hiện tại đây.'
              }
              actionLabel={tab === 'active' ? '+ Tham gia lớp' : undefined}
              onAction={tab === 'active' ? () => router.push(ROUTES.STUDENT_CLASS.JOIN) : undefined}
            />
          </Card>
        ) : (
          visibleClasses.map((cls) => {
            const todoCount = assignments.filter(
              (a) => a.classId === cls.id && a.status === 'todo'
            ).length;
            const progressPct =
              cls.lessonCount > 0 ? Math.round((cls.completedLessons / cls.lessonCount) * 100) : 0;

            return (
              <Card
                key={cls.id}
                onPress={() =>
                  router.push({
                    pathname: ROUTES.STUDENT_CLASS.DETAIL,
                    params: { id: cls.id },
                  })
                }
                className="gap-3">
                <View className="flex-row items-start justify-between gap-3">
                  <View
                    className="h-11 w-11 items-center justify-center rounded-[12px]"
                    style={{ backgroundColor: `${cls.coverColor}18` }}>
                    <BookOpen size={20} color={cls.coverColor} />
                  </View>

                  <View className="flex-1 gap-0.5">
                    <Text className="text-[16px] font-bold text-ink-primary">{cls.name}</Text>
                    <Text className="text-[12px] text-ink-secondary">
                      {cls.subject} · {cls.lecturerName}
                    </Text>
                  </View>

                  <ChevronRight size={18} color={NetHocColors.textSecondary} />
                </View>

                <View className="gap-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[12px] text-ink-secondary">
                      Tiến độ: {cls.completedLessons}/{cls.lessonCount} bài học
                    </Text>
                    <Text className="text-[12px] font-semibold text-primary">{progressPct}%</Text>
                  </View>
                  <View className="h-[5px] w-full overflow-hidden rounded-full bg-border">
                    <View
                      className="h-full rounded-full"
                      style={{ width: `${progressPct}%`, backgroundColor: cls.coverColor }}
                    />
                  </View>
                </View>

                <View className="flex-row items-center justify-between border-t border-border pt-2.5">
                  <Badge
                    label={
                      todoCount > 0 ? `${todoCount} bài tập chưa làm` : 'Không có bài tập mới'
                    }
                    tone={todoCount > 0 ? 'warning' : 'success'}
                  />
                  <Text className="text-[12px] font-semibold text-primary">Vào lớp học →</Text>
                </View>
              </Card>
            );
          })
        )}

        {tab === 'active' && visibleClasses.length > 0 ? (
          <View className="pt-2">
            <Button
              label="Quét mã QR để vào lớp"
              variant="secondary"
              size="md"
              onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN_QR)}
            />
          </View>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}
