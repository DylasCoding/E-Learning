import { ClassList } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Archive, BookOpen, MoreVertical } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { cn } from '@/utils';

const COVER_IMAGES = [
  require('@/assets/figma/class-cover-1.png'),
  require('@/assets/figma/class-cover-2.png'),
];

/**
 * F014 — Danh sách lớp của tôi khớp Figma node 759:18501
 */
export default function StudentClassesScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <ClassList />;
}
function DemoScreen() {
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
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-4 px-5 pt-2">
          {/* Top borderless header row matching Figma F014 */}
          <View className="h-11 flex-row items-center justify-between">
            <Text className="pl-2 text-[16px] font-bold text-ink-primary">Lớp của tôi</Text>
            <Pressable
              onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN_QR)}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center">
              <MoreVertical size={20} color={NetHocColors.textMuted} />
            </Pressable>
          </View>

          <View className="gap-1.5">
            <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
              Lớp học của bạn
            </Text>
            <Text className="text-[14px] text-ink-secondary">
              {activeClasses.length} lớp đang học · Học kỳ I
            </Text>
          </View>

          <Button
            label="+ Tham gia lớp"
            onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN)}
          />

          {/* Clean underline tabs matching Figma F014 */}
          <View className="flex-row border-b border-border pt-1">
            <Pressable
              onPress={() => setTab('active')}
              className={cn(
                'flex-1 items-center border-b-2 pb-3',
                tab === 'active' ? 'border-primary' : 'border-transparent'
              )}>
              <Text
                className={cn(
                  'text-[14px] font-semibold',
                  tab === 'active' ? 'text-primary' : 'text-ink-secondary'
                )}>
                Đang học ({activeClasses.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('archived')}
              className={cn(
                'flex-1 items-center border-b-2 pb-3',
                tab === 'archived' ? 'border-primary' : 'border-transparent'
              )}>
              <Text
                className={cn(
                  'text-[14px] font-semibold',
                  tab === 'archived' ? 'text-primary' : 'text-ink-secondary'
                )}>
                Đã lưu trữ ({archivedClasses.length})
              </Text>
            </Pressable>
          </View>

          {visibleClasses.length === 0 ? (
            <Card bordered={false} className="mt-2">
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
                onAction={
                  tab === 'active' ? () => router.push(ROUTES.STUDENT_CLASS.JOIN) : undefined
                }
              />
            </Card>
          ) : (
            <View className="gap-4 pt-1">
              {visibleClasses.map((cls, idx) => {
                const todoCount = assignments.filter(
                  (a) => a.classId === cls.id && a.status === 'todo'
                ).length;

                return (
                  <Pressable
                    key={cls.id}
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_CLASS.DETAIL,
                        params: { id: cls.id },
                      })
                    }
                    className="gap-3 rounded-[20px] bg-surface p-4 active:opacity-90">
                    <Image
                      source={COVER_IMAGES[idx % COVER_IMAGES.length]}
                      style={{ width: '100%', height: 140, borderRadius: 14 }}
                      contentFit="cover"
                    />

                    <View className="gap-1">
                      <Text className="text-[18px] font-bold text-ink-primary">{cls.name}</Text>
                      <Text className="text-[13px] text-ink-secondary">
                        {cls.subject} · {cls.lecturerName}
                      </Text>
                    </View>

                    <Badge
                      label={
                        todoCount > 0 ? `${todoCount} bài tập chưa làm` : 'Không có bài tập mới'
                      }
                      tone={todoCount > 0 ? 'primary' : 'success'}
                    />

                    <Text className="text-[13px] font-semibold text-primary">Vào lớp học →</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
