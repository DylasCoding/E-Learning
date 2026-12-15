import { useClasses } from '@/features/classes/services';
import { Result } from '@/components/layout/Resource';
import { useResource } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ClipboardList } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card, EmptyState, SkeletonCard } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useDevScenarioStore } from '@/store';
import { cn } from '@/utils';

type AssignmentTab = 'todo' | 'submitted' | 'overdue';

/**
 * F031 — Danh sách bài tập (Cần làm · Đã nộp · Quá hạn + Lọc theo lớp + Trạng thái rỗng)
 * Khớp từng chi tiết Figma node 759:23577
 */
export default function StudentAssignmentsScreen() {
  const { status, classId } = useLocalSearchParams<{ status?: string; classId?: string }>();
  return <AssignmentCatalog key={String(status) + classId} initialClass={classId} initialTab={status === 'submitted' ? 'submitted' : 'todo'} />;
}

type CatalogAssignment = {
  id: string;
  title: string;
  classId: string;
  className: string;
  type: 'essay' | 'quiz';
  dueDateLabel: string;
  status: AssignmentTab | 'returned' | 'graded';
  score?: number;
  maxScore: number;
};

function AssignmentCatalog({ initialTab, initialClass }: { initialTab: AssignmentTab; initialClass?: string }) {
  const demo = APP_CONFIG.useMockApi;
  const [tab, setTab] = useState<AssignmentTab>(initialTab);
  const [skip, setSkip] = useState(0);
  const [filterId, setFilterId] = useState(initialClass || 'all');

  const studentId = useMockDbStore(s => s.studentId);
  const assignments = useMockDbStore((s) => s.assignments);
  const classes = useMockDbStore((s) => s.classes);
  const scenario = useDevScenarioStore((s) => s.scenario);

  const joinedClassIds = useMemo(
    () =>
      new Set(
        classes
          .filter((c) => c.status === 'active' && c.enrollmentStatus === 'joined')
          .map((c) => c.id)
      ),
    [classes]
  );

  const studentAssignments = useMemo(
    () => assignments.filter((a) => joinedClassIds.has(a.classId) && (!a.targetIds || a.targetIds.includes(studentId))),
    [assignments, joinedClassIds, studentId]
  );

  const realClasses = useClasses('', 0, undefined, !demo);
  const demoFilters = useMemo(
    () => [
      { id: 'all', label: 'Tất cả lớp học' },
      ...classes
        .filter((c) => c.status === 'active' && c.enrollmentStatus === 'joined')
        .map((c) => ({ id: c.id, label: c.name })),
    ],
    [classes]
  );

  const filterOptions = demo ? demoFilters : [
    { id: 'all', label: 'Tất cả lớp học' },
    ...(realClasses.data ?? []).map((c) => ({ id: c.id, label: c.name })),
  ];
  const activeFilter = filterOptions.find((option) => option.id === filterId) ?? {
    id: filterId, label: 'Lớp đã chọn',
  };
  const query = useResource<(Omit<CatalogAssignment, 'type' | 'dueDateLabel' | 'maxScore'> & {
    kind: CatalogAssignment['type']; dueAt: string;
  })[]>(
    (activeFilter.id === 'all' ? '' : '/classes/' + activeFilter.id) + '/assignments?skip=' + skip,
    !demo,
    20000,
  );

  const rows: CatalogAssignment[] = demo ? studentAssignments : (query.data ?? []).map((w) => ({
    ...w,
    type: w.kind,
    dueDateLabel: new Date(w.dueAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
    maxScore: 10,
  }));
  const filtered = rows.filter((a) => {
    if (demo && scenario === 'empty') return false;
    const matchClass = activeFilter.id === 'all' || a.classId === activeFilter.id;
    const status = a.status === 'returned' ? 'todo' : a.status === 'graded' ? 'submitted' : a.status;
    return matchClass && status === tab;
  });
  const todoCount = rows.filter((a) => a.status === 'todo').length;
  const openAssignment = (asg: CatalogAssignment) => {
    if (asg.type === 'quiz') {
      router.push({ pathname: ROUTES.STUDENT_ASSIGNMENTS.QUIZ_INTRO, params: { id: asg.id } });
    } else {
      router.push({ pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_DETAIL, params: { id: asg.id } });
    }
  };

  const tabMeta: Record<AssignmentTab, { label: string; emptyTitle: string; emptyDesc: string }> = {
    todo: {
      label: 'Cần làm',
      emptyTitle: 'Tuyệt vời! Bạn đã làm hết bài tập',
      emptyDesc: 'Khi giảng viên giao bài tập hoặc bài kiểm tra mới, chúng sẽ hiện tại đây.',
    },
    submitted: {
      label: 'Đã nộp',
      emptyTitle: 'Chưa có bài nào đã nộp',
      emptyDesc: 'Các bài tự luận và kiểm tra bạn đã nộp sẽ được lưu lịch sử ở đây.',
    },
    overdue: {
      label: 'Quá hạn',
      emptyTitle: 'Không có bài quá hạn',
      emptyDesc: 'Bạn đang giữ tiến độ nộp bài rất đúng hạn!',
    },
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-4 px-5 pt-2">
          {/* Borderless Header matching Figma F031 */}
          <View className="h-11 justify-center">
            <Text className="pl-2 text-[16px] font-bold text-ink-primary">Bài tập & kiểm tra</Text>
          </View>

          <View className="gap-1.5">
            <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
              Không bỏ lỡ một hạn nộp.
            </Text>
            <Text className="text-[14px] text-ink-secondary">
              Theo dõi bài tập và kiểm tra của bạn.
            </Text>
          </View>

          {/* Class filter dropdown */}
          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-ink-primary">Lọc theo lớp</Text>
            <Pressable
              onPress={() => { setSkip(0); setFilterId(filterOptions[(filterOptions.indexOf(activeFilter) + 1) % filterOptions.length].id); }}
              className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4">
              <Text className="text-[14px] text-ink-primary" numberOfLines={1}>
                {activeFilter.label}
              </Text>
              <ChevronDown size={18} color={NetHocColors.textMuted} />
            </Pressable>
          </View>

          {/* 3 Rounded Pill Tabs matching Figma F031 */}
          <View className="flex-row gap-2.5">
            {(['todo', 'submitted', 'overdue'] as const).map((key) => {
              const active = tab === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setTab(key)}
                  className={cn(
                    'flex-1 items-center rounded-full py-2.5',
                    active ? 'bg-primary' : 'bg-surface'
                  )}>
                  <Text
                    className={cn(
                      'text-[13px] font-semibold',
                      active ? 'text-white' : 'text-ink-secondary'
                    )}>
                    {tabMeta[key].label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Soft blue reminder banner when todo items exist */}
          {tab === 'todo' && todoCount > 0 ? (
            <View className="gap-1 rounded-[16px] bg-primary-soft p-4">
              <Text className="text-[14px] font-bold text-ink-primary">
                {todoCount} bài đến hạn sắp tới
              </Text>
              <Text className="text-[13px] text-ink-secondary">
                Dành một chút thời gian để hoàn thành nhé.
              </Text>
            </View>
          ) : null}

          <Text className="pt-1 text-[17px] font-bold text-ink-primary">
            {tabMeta[tab].label} · {filtered.length} bài
          </Text>

          {!demo && query.error ? <Result query={query}>{() => null}</Result>
            : !demo && query.isLoading ? <SkeletonCard />
            : filtered.length === 0 ? (
            <Card bordered={false}>
              <EmptyState
                icon={<ClipboardList size={28} color={NetHocColors.primary} />}
                title={tabMeta[tab].emptyTitle}
                description={tabMeta[tab].emptyDesc}
              />
            </Card>
          ) : (
            <View className="gap-3.5">
              {filtered.map((asg) => (
                <Pressable
                  key={asg.id}
                  onPress={() => openAssignment(asg)}
                  className="gap-2.5 rounded-[20px] bg-surface p-4 active:opacity-90">
                  <View className="flex-row items-center gap-2">
                    <Badge
                      label={asg.type === 'essay' ? 'Tự luận' : 'Trắc nghiệm'}
                      tone="primary"
                    />
                    {asg.status === 'graded' ? (
                      <Badge label={`${asg.score}/${asg.maxScore} điểm`} tone="success" />
                    ) : asg.status === 'submitted' ? (
                      <Badge label="Đã nộp" tone="success" />
                    ) : asg.status === 'returned' ? (
                      <Badge label="Trả làm lại" tone="danger" />
                    ) : asg.status === 'overdue' ? (
                      <Badge label="Quá hạn" tone="danger" />
                    ) : demo && asg.type === 'essay' ? (
                      <Badge label="Hôm nay" tone="warning" />
                    ) : (
                      <Badge label="Sắp tới" tone="neutral" />
                    )}
                  </View>

                  <Text className="text-[16px] font-bold text-ink-primary">{asg.title}</Text>
                  <Text className="text-[13px] text-ink-secondary">{asg.className}</Text>

                  <View className="flex-row items-center justify-between pt-1">
                    <Text className="text-[12px] text-ink-secondary">Hạn nộp</Text>
                    <Text className="text-[13px] font-bold text-ink-primary">
                      {asg.dueDateLabel}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
          {!demo && skip > 0 && <Button label="Trang trước" variant="ghost" onPress={() => setSkip(skip - 50)} />}
          {!demo && query.data?.length === 50 && <Button label="Trang sau" variant="ghost" onPress={() => setSkip(skip + 50)} />}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
