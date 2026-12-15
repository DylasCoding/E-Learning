import { useClasses } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { Result, Action } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Archive, BookOpen, MoreVertical } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card, EmptyState, SkeletonCard } from '@/components/ui';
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
  const { archived } = useLocalSearchParams<{ archived?: string }>();
  return <ClassCatalog key={archived} initiallyArchived={archived === 'true'} />;
}

function ClassCatalog({ initiallyArchived }: { initiallyArchived: boolean }) {
  const demo = APP_CONFIG.useMockApi;
  const [tab, setTab] = useState<'active' | 'archived'>(initiallyArchived ? 'archived' : 'active');
  const [skip, setSkip] = useState(0);
  const classes = useMockDbStore((s) => s.classes);
  const assignments = useMockDbStore((s) => s.assignments);
  const active = useClasses('', tab === 'active' ? skip : 0, false, !demo);
  const archived = useClasses('', tab === 'archived' ? skip : 0, true, !demo);
  const requests = useResource<
    { classId: string; status: string; class: { name: string; code: string } }[]
  >('/classes/requests', !demo, 15000);
  const join = useWrite('/classes/join');
  const query = tab === 'active' ? active : archived;
  const mockRows = (status: 'active' | 'archived') =>
    classes.filter((c) => c.status === status && c.enrollmentStatus === 'joined').map((c) => ({
      ...c,
      todoCount: assignments.filter((a) => a.classId === c.id && a.status === 'todo').length,
    }));
  const apiRows = (rows: NonNullable<typeof active.data>) => rows.map((c) => ({
    ...c,
    lecturerName: c.lecturer.fullName,
    todoCount: c.archived ? 0 : c._count.assignments ?? 0,
  }));
  const activeClasses = demo ? mockRows('active') : apiRows(active.data ?? []);
  const archivedClasses = demo ? mockRows('archived') : apiRows(archived.data ?? []);
  const visibleClasses = tab === 'active' ? activeClasses : archivedClasses;
  const count = (length: number) => length === 50 && !demo ? '50+' : length;
  const select = (next: typeof tab) => {
    if (tab === next) return;
    setSkip(0);
    setTab(next);
  };
  const semester = activeClasses[0]?.semester;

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
              {count(activeClasses.length)} lớp đang học{demo ? ' · Học kỳ I' : semester ? ' · ' + semester : ''}
            </Text>
          </View>

          <Button
            label="+ Tham gia lớp"
            onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN)}
          />

          {/* Clean underline tabs matching Figma F014 */}
          <View className="flex-row border-b border-border pt-1">
            <Pressable
              onPress={() => select('active')}
              className={cn(
                'flex-1 items-center border-b-2 pb-3',
                tab === 'active' ? 'border-primary' : 'border-transparent'
              )}>
              <Text
                className={cn(
                  'text-[14px] font-semibold',
                  tab === 'active' ? 'text-primary' : 'text-ink-secondary'
                )}>
                Đang học ({count(activeClasses.length)})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => select('archived')}
              className={cn(
                'flex-1 items-center border-b-2 pb-3',
                tab === 'archived' ? 'border-primary' : 'border-transparent'
              )}>
              <Text
                className={cn(
                  'text-[14px] font-semibold',
                  tab === 'archived' ? 'text-primary' : 'text-ink-secondary'
                )}>
                Đã lưu trữ ({count(archivedClasses.length)})
              </Text>
            </Pressable>
          </View>

          {!demo && tab === 'active' && requests.data?.length ? (
            <Result query={requests}>
              {(rows) => rows.map((request) => (
                <Card key={request.classId} className="gap-2">
                  <Text className="font-semibold text-ink-primary">{request.class.name}</Text>
                  {request.status === 'invited' ? (
                    <Action task={join} label="Nhận lời mời" body={{ code: request.class.code }} />
                  ) : (
                    <Text className="text-ink-secondary">{request.status === 'pending' ? 'Chờ duyệt' : 'Đã bị từ chối'}</Text>
                  )}
                </Card>
              ))}
            </Result>
          ) : null}
          {!demo && query.error ? (
            <Result query={query}>{() => null}</Result>
          ) : !demo && query.isLoading ? <SkeletonCard /> : visibleClasses.length === 0 ? (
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
                const { todoCount } = cls;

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
          {!demo && skip > 0 && <Button variant="ghost" label="Trang trước" onPress={() => setSkip(skip - 50)} />}
          {!demo && query.data?.length === 50 && <Button variant="ghost" label="Trang sau" onPress={() => setSkip(skip + 50)} />}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
