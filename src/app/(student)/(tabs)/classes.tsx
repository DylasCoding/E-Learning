import { ClassCover } from '@/features/classes/components/ClassCover';
import { EmptyClassCard } from '@/features/classes/components/StudentBoard';
import { courseTitle, useClasses } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { Result, Action } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Archive } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card, EmptyState, SkeletonCard } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { cn } from '@/utils';

const CLASS_COVER = require('@/assets/figma/class-cover-1.png');

/**
 * F014 — Danh sách lớp của tôi khớp Figma node 759:18501
 */
export default function StudentClassesScreen() {
  const { archived, left } = useLocalSearchParams<{ archived?: string; left?: string }>();
  return <ClassCatalog key={archived} initiallyArchived={archived === 'true'} afterLeave={left === 'true'} />;
}

function ClassCatalog({ initiallyArchived, afterLeave }: { initiallyArchived: boolean; afterLeave: boolean }) {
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
  const empty = tab === 'active' && !skip && !activeClasses.length && (demo || query.isSuccess);
  const enterCode = () => router.push(ROUTES.STUDENT_CLASS.JOIN);

  return (
    <ScreenContainer className="bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-[20px] px-[20px]">
          {/* Top borderless header row matching Figma F014 */}
          <View className="h-[56px] flex-row items-center justify-between">
            <Text className="pl-[36px] text-[14px] font-semibold text-ink-primary">Lớp của tôi</Text>
            <Pressable
              onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN_QR)}
              hitSlop={8}
              className="h-9 w-[24px] items-center justify-center">
              <Image source={require('@/assets/figma/class-options.svg')} style={{ width: 4, height: 20 }} />
            </Pressable>
          </View>

          <View className="-mt-[4px] gap-[20px]">
            <Text className="text-[26px] leading-[38px] font-semibold text-ink-primary">
              Lớp học của bạn
            </Text>
            {tab === 'active' && !empty && <Text className="text-[14px] leading-[20px] text-ink-secondary">
              {count(activeClasses.length)} lớp đang học{demo ? ' · Học kỳ I' : semester ? ' · ' + semester : ''}
            </Text>}
          </View>

          {!empty && <Button label="+ Tham gia lớp" onPress={enterCode} />}

          {/* Clean underline tabs matching Figma F014 */}
          <View className="h-[39px] flex-row border-b border-border">
            <Pressable
              onPress={() => select('active')}
              className={cn(
                'flex-1 items-center justify-center border-b-[3px]',
                tab === 'active' ? 'border-primary' : 'border-transparent'
              )}>
              <Text
                className={cn(
                  'text-[12px] font-semibold',
                  tab === 'active' ? 'text-primary' : 'text-ink-secondary'
                )}>
                Đang học ({count(activeClasses.length)})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => select('archived')}
              className={cn(
                'flex-1 items-center justify-center border-b-[3px]',
                tab === 'archived' ? 'border-primary' : 'border-transparent'
              )}>
              <Text
                className={cn(
                  'text-[12px] font-semibold',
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
            empty ? <EmptyClassCard title="Chưa có lớp học" body="Tham gia lớp bằng mã do giảng viên cung cấp. Mọi bài học và bài tập sẽ nằm ở đây." action="+ Tham gia lớp" open={enterCode} /> :
            <Card bordered={false} className="mt-2">
              <EmptyState icon={<Archive size={28} color={NetHocColors.primary} />} title="Chưa có lớp đã lưu trữ"
                description="Các lớp đã kết thúc học kỳ sẽ xuất hiện tại đây." />
            </Card>
          ) : (
            <View className="gap-[20px]">
              {visibleClasses.map((cls, index) => {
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
                    <ClassCover coverId={"coverId" in cls ? cls.coverId : null}
                      source={afterLeave && tab === 'active' && index === 1 ? require('@/assets/figma/class-cover-2.png') : CLASS_COVER}
                      style={{ width: '100%', height: 104, borderRadius: 12 }}
                      contentFit="cover"
                    />

                    <View className="gap-[12px]">
                      <Text className="text-[18px] leading-[26px] font-semibold text-ink-primary">{courseTitle(cls)}</Text>
                      <Text className="text-[12px] leading-[17px] text-ink-secondary">
                        {cls.subject} · {tab === 'archived' && cls.semester ? cls.semester + ' · ' : ''}{cls.lecturerName.startsWith('GV ') ? cls.lecturerName : 'GV ' + cls.lecturerName}
                      </Text>
                    </View>

                    <Badge className="py-[6px]" textClassName="leading-[13px]"
                      label={tab === 'archived' ? 'Đã lưu trữ · Chỉ xem' :
                        todoCount > 0 ? `${todoCount} bài tập chưa làm` : 'Không có bài tập mới'
                      }
                      tone={tab === 'archived' ? 'warning' : todoCount > 0 ? 'primary' : 'success'}
                    />

                    <Text className="text-[12px] leading-[17px] text-primary">{tab === 'archived' ? 'Xem tài liệu đã lưu →' : 'Vào lớp học →'}</Text>
                  </Pressable>
                );
              })}
              {tab === 'archived' && <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
                <Text className="text-[14px] font-semibold text-ink-primary">Lớp đã kết thúc</Text>
                <Text className="text-[14px] leading-[20px] text-ink-secondary">Bạn có thể xem lại bài học và tài liệu. Không thể gửi bài tập hoặc bình luận mới.</Text>
              </View>}
            </View>
          )}
          {!demo && skip > 0 && <Button variant="ghost" label="Trang trước" onPress={() => setSkip(skip - 50)} />}
          {!demo && query.data?.length === 50 && <Button variant="ghost" label="Trang sau" onPress={() => setSkip(skip + 50)} />}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
