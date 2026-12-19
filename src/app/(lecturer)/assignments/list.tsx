import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  MessageSquare,
  PencilLine,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { useLecturerAssignments } from '@/features/live/lecturer';
import {
  type LecturerAssignmentCard,
} from '@/features/lecturer/phase7MockData';
import { useMockDbStore } from '@/mocks/db';
import { useDevScenarioStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const ALL_CLASSES = 'Tất cả lớp';
const EMPTY_FILTER = 'Chưa có bài (Rỗng)';
const STATUS_FILTERS = ['Tất cả trạng thái', 'Đang mở', 'Đã đóng'] as const;

/**
 * F069 (Danh sách bài đã giao: Mặc định & Rỗng) + F070 (BottomSheet Chọn loại bài)
 */
export default function LecturerAssignmentsListScreen() {
  const scenario = useDevScenarioStore((s) => s.scenario);
  const storeAssignments = useMockDbStore((s) => s.assignments);

  const live = !APP_CONFIG.useMockApi;
  const classes = useMockDbStore((s) => s.classes);
  const { data: lecturerAssignments } = useLecturerAssignments();
  const CLASS_FILTERS = live
    ? [ALL_CLASSES, ...classes.filter((c) => c.status === 'active').map((c) => c.code)]
    : [ALL_CLASSES, 'UX01', 'FG01', EMPTY_FILTER];
  const [classFilter, setClassFilter] = useState<string>(ALL_CLASSES);
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_FILTERS)[number]>('Tất cả trạng thái');
  const [pickerOpen, setPickerOpen] = useState<'class' | 'status' | null>(null);
  const [createSheetOpen, setCreateSheetOpen] = useState(false);

  const allItems = useMemo<LecturerAssignmentCard[]>(() => {
    const extra: LecturerAssignmentCard[] = storeAssignments
      .filter((a) => a.id.startsWith('asg-'))
      .map((a) => ({
        id: a.id,
        title: a.title,
        classCode: a.className.slice(0, 6),
        className: a.className,
        courseLabel: a.className,
        type: a.type,
        status: 'open',
        submittedCount: a.submittedCount,
        totalCount: a.totalStudents,
        unsubmittedCount: Math.max(0, a.totalStudents - a.submittedCount),
        lateCount: 0,
        pendingGradeCount: a.submittedCount,
        gradedCount: 0,
        dueLabel: a.dueDateLabel,
        maxScore: a.maxScore,
      }));
    // Live data already includes everything the lecturer created.
    return live ? lecturerAssignments : [...extra, ...lecturerAssignments];
  }, [storeAssignments, lecturerAssignments, live]);

  const filtered = useMemo(() => {
    if (scenario === 'empty' || classFilter === EMPTY_FILTER) return [];
    return allItems.filter((item) => {
      if (classFilter !== ALL_CLASSES && item.classCode !== classFilter) return false;
      if (statusFilter === 'Đang mở' && item.status !== 'open') return false;
      if (statusFilter === 'Đã đóng' && item.status !== 'closed') return false;
      return true;
    });
  }, [allItems, classFilter, statusFilter, scenario]);

  const totalPendingGrading = useMemo(
    () => allItems.reduce((sum, item) => sum + item.pendingGradeCount, 0),
    [allItems]
  );

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Bài đã giao</Text>
        <Pressable
          onPress={() =>
            router.push({ pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADEBOOK, params: { id: 'cls-ux01' } })
          }
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}>
        {/* Title & Subtitle */}
        <View className="gap-1 px-5 pt-2">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            Giao bài, nắm tiến độ.
          </Text>
          <Text className="text-[13px] text-[#475569]">Học kỳ I · 2026–2027 · 16/10/2026</Text>
        </View>

        {/* 2 Underline Tabs: Bài đã giao | Chấm bài · 20 */}
        <View className="mt-4 flex-row border-b border-[#e2e8f0] px-5">
          <View className="relative h-[44px] flex-1 items-center justify-center">
            <Text className="text-[14px] font-semibold text-[#2563eb]">Bài đã giao</Text>
            <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
          </View>
          <Pressable
            onPress={() => router.push(ROUTES.LECTURER_TABS.GRADING)}
            className="h-[44px] flex-1 items-center justify-center">
            <Text className="text-[14px] text-[#475569]">Chấm bài · {totalPendingGrading}</Text>
          </Pressable>
        </View>

        {/* Filter Chips */}
        <View className="flex-row gap-2 px-5 pt-4">
          <Pressable
            onPress={() => setPickerOpen('class')}
            className={`h-[36px] flex-row items-center gap-1.5 rounded-full border px-3.5 ${
              classFilter !== 'Tất cả lớp'
                ? 'border-[#2563eb] bg-[#dbeafe]'
                : 'border-[#e2e8f0] bg-white'
            }`}>
            <Text
              className={`text-[13px] font-medium ${
                classFilter !== 'Tất cả lớp' ? 'text-[#2563eb]' : 'text-[#475569]'
              }`}>
              {classFilter}
            </Text>
            <ChevronDown size={14} color="#64748b" />
          </Pressable>

          <Pressable
            onPress={() => setPickerOpen('status')}
            className={`h-[36px] flex-row items-center gap-1.5 rounded-full border px-3.5 ${
              statusFilter !== 'Tất cả trạng thái'
                ? 'border-[#2563eb] bg-[#dbeafe]'
                : 'border-[#e2e8f0] bg-white'
            }`}>
            <Text
              className={`text-[13px] font-medium ${
                statusFilter !== 'Tất cả trạng thái' ? 'text-[#2563eb]' : 'text-[#475569]'
              }`}>
              {statusFilter}
            </Text>
            <ChevronDown size={14} color="#64748b" />
          </Pressable>
        </View>

        {/* Assignment Cards or Empty State (F069 Rỗng) */}
        <View className="gap-4 px-5 pt-4">
          {filtered.length === 0 ? (
            <View className="mt-4 items-center gap-3 rounded-[20px] bg-white p-6">
              <View className="h-[48px] w-[48px] items-center justify-center rounded-[14px] bg-[#dbeafe]">
                <ClipboardList size={24} color={NetHocColors.primary} />
              </View>
              <Text className="text-center text-[18px] font-bold text-[#0f172a]">
                Chưa có bài nào được giao
              </Text>
              <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
                Tạo bài tập tự luận, bài kiểm tra trắc nghiệm hoặc câu hỏi nhanh để theo dõi tiến
                độ nộp bài theo từng lớp.
              </Text>
              {classFilter === 'Chưa có bài (Rỗng)' ? (
                <Pressable
                  onPress={() => setClassFilter('Tất cả lớp')}
                  className="mt-1 h-[40px] items-center justify-center rounded-full border border-[#2563eb] px-5">
                  <Text className="text-[13px] font-semibold text-[#2563eb]">
                    Xem tất cả lớp
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            filtered.map((item) => {
              const pct = Math.round((item.submittedCount / Math.max(1, item.totalCount)) * 100);
              const isQuiz = item.type === 'quiz';
              return (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    isQuiz
                      ? router.push({
                          pathname: ROUTES.LECTURER_ASSIGNMENTS.QUIZ_RESULT,
                          params: { id: item.id, title: item.title },
                        })
                      : router.push({
                          pathname: ROUTES.LECTURER_ASSIGNMENTS.TRACKING,
                          params: { id: item.id, title: item.title },
                        })
                  }
                  className="gap-3 rounded-[20px] bg-white p-4">
                  {/* Top row: Status pill + Type label */}
                  <View className="flex-row items-center justify-between">
                    <View
                      className={`rounded-full px-3 py-1 ${
                        item.status === 'open' ? 'bg-[#dcfce7]' : 'bg-[#f1f5f9]'
                      }`}>
                      <Text
                        className={`text-[12px] font-semibold ${
                          item.status === 'open' ? 'text-[#15803d]' : 'text-[#475569]'
                        }`}>
                        {item.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                      </Text>
                    </View>
                    <Text className="text-[12px] text-[#475569]">
                      {isQuiz ? 'Trắc nghiệm' : 'Tự luận'}
                    </Text>
                  </View>

                  {/* Title & Course */}
                  <View className="gap-1">
                    <Text className="text-[17px] font-bold leading-[23px] text-[#0f172a]">
                      {item.title}
                    </Text>
                    <Text className="text-[13px] text-[#475569]">{item.courseLabel}</Text>
                  </View>

                  {/* Submission progress */}
                  <View className="gap-1.5">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[14px] font-bold text-[#0f172a]">
                        Đã nộp {item.submittedCount}/{item.totalCount}
                      </Text>
                      {item.unsubmittedCount > 0 ? (
                        <Text className="text-[13px] font-medium text-[#b91c1c]">
                          {item.unsubmittedCount} chưa nộp
                        </Text>
                      ) : (
                        <Text className="text-[13px] font-medium text-[#15803d]">Đủ 100%</Text>
                      )}
                    </View>
                    <View className="h-[6px] overflow-hidden rounded-full bg-[#e2e8f0]">
                      <View
                        className="h-full rounded-full bg-[#2563eb]"
                        style={{ width: `${pct}%` }}
                      />
                    </View>
                  </View>

                  {/* Bottom row: Due date + Pending grade / Result link */}
                  <View className="flex-row items-center justify-between pt-0.5">
                    <Text className="text-[12px] text-[#475569]">{item.dueLabel}</Text>
                    <Pressable
                      onPress={() =>
                        isQuiz
                          ? router.push({
                              pathname: ROUTES.LECTURER_ASSIGNMENTS.QUIZ_RESULT,
                              params: { id: item.id, title: item.title },
                            })
                          : router.push(ROUTES.LECTURER_TABS.GRADING)
                      }
                      hitSlop={8}>
                      <Text
                        className={`text-[13px] font-bold ${
                          isQuiz ? 'text-[#2563eb]' : 'text-[#a45309]'
                        }`}>
                        {isQuiz
                          ? 'Xem kết quả ›'
                          : `${item.pendingGradeCount} chờ chấm ›`}
                      </Text>
                    </Pressable>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Fixed Bottom Primary Pill CTA */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={() => setCreateSheetOpen(true)}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">+ Tạo bài mới</Text>
        </Pressable>
      </View>

      {/* F070: BottomSheet Chọn loại bài matching exact Figma frame 759:19839 */}
      <BottomSheet
        visible={createSheetOpen}
        title="Bạn muốn giao bài gì?"
        onClose={() => setCreateSheetOpen(false)}>
        <View className="gap-3 pb-3">
          <Text className="text-[14px] text-[#475569]">
            Chọn loại bài phù hợp với học phần.
          </Text>

          <Pressable
            onPress={() => {
              setCreateSheetOpen(false);
              router.push(ROUTES.LECTURER_ASSIGNMENTS.CREATE_ESSAY);
            }}
            className="flex-row items-center gap-3.5 rounded-[16px] border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <View className="h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-white">
              <PencilLine size={20} color="#64748b" />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[15px] font-bold text-[#0f172a]">Bài tập tự luận</Text>
              <Text className="text-[12px] text-[#475569]">
                Nhận văn bản, ảnh hoặc PDF · Chấm rubric
              </Text>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </Pressable>

          <Pressable
            onPress={() => {
              setCreateSheetOpen(false);
              router.push(ROUTES.LECTURER_ASSIGNMENTS.QUIZ_SETUP);
            }}
            className="flex-row items-center gap-3.5 rounded-[16px] border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <View className="h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-white">
              <CheckSquare size={20} color="#64748b" />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[15px] font-bold text-[#0f172a]">
                Bài kiểm tra trắc nghiệm
              </Text>
              <Text className="text-[12px] text-[#475569]">
                Soạn câu hỏi · Tự chấm · Phân tích kết quả
              </Text>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </Pressable>

          <Pressable
            onPress={() => {
              setCreateSheetOpen(false);
              router.push({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.CREATE_ESSAY,
                params: { mode: 'quick' },
              });
            }}
            className="flex-row items-center gap-3.5 rounded-[16px] border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <View className="h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-white">
              <MessageSquare size={20} color="#64748b" />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[15px] font-bold text-[#0f172a]">Câu hỏi nhanh</Text>
              <Text className="text-[12px] text-[#475569]">
                Kiểm tra mức độ hiểu bài ngay trong lớp
              </Text>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </Pressable>
        </View>
      </BottomSheet>

      {/* Filter BottomSheet */}
      <BottomSheet
        visible={pickerOpen !== null}
        title={pickerOpen === 'class' ? 'Lọc theo lớp học phần' : 'Lọc theo trạng thái'}
        onClose={() => setPickerOpen(null)}>
        <View className="gap-2 pb-2">
          {(pickerOpen === 'class' ? CLASS_FILTERS : STATUS_FILTERS).map((opt) => {
            const active = (pickerOpen === 'class' ? classFilter : statusFilter) === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => {
                  if (pickerOpen === 'class') {
                    setClassFilter(opt as (typeof CLASS_FILTERS)[number]);
                  } else {
                    setStatusFilter(opt as (typeof STATUS_FILTERS)[number]);
                  }
                  setPickerOpen(null);
                }}
                className={`rounded-[12px] border p-3.5 ${
                  active ? 'border-[#2563eb] bg-[#dbeafe]' : 'border-[#e2e8f0] bg-white'
                }`}>
                <Text
                  className={`text-[14px] font-semibold ${
                    active ? 'text-[#2563eb]' : 'text-[#0f172a]'
                  }`}>
                  {opt}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
