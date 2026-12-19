import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, Check, CheckCircle2, Clock } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { ddmmyyyy, vnDateTime } from '@/features/live/format';
import { createAssignmentRemote, useClassStudents } from '@/features/live/lecturer';
import { toApiQuestion, useQuizDraftStore } from '@/features/live/quiz';
import { refreshAssignments } from '@/mocks/remote';
import { HttpClientError } from '@/services/api';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const LIVE = !APP_CONFIG.useMockApi;
const FIXTURE_TARGET_CLASSES = [
  { id: 'cls-ux01', label: 'UI/UX · UX01 · 40 sinh viên', shortCode: 'UX01', students: 40 },
  { id: 'cls-rn02', label: 'UI/UX · UX02 · 40 sinh viên', shortCode: 'UX02', students: 40 },
  { id: 'cls-db03', label: 'UI/UX · UX03 · 40 sinh viên', shortCode: 'UX03', students: 40 },
];

function parseDateDdMmYyyy(input: string): number | null {
  const parts = input.trim().split('/');
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts.map(Number);
  if (!dd || !mm || !yyyy) return null;
  return new Date(yyyy, mm - 1, dd).getTime();
}

/**
 * F075 (Giao bài: Chọn nhiều lớp & Lỗi hạn nộp trước ngày mở) + F075-S (Giao bài thành công)
 */
export default function AssignToClassesScreen() {
  const { title, type, meta } = useLocalSearchParams<{
    title?: string;
    type?: string;
    meta?: string;
  }>();
  const createAssignment = useMockDbStore((s) => s.createAssignment);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const assignmentTitle = title || 'Phác thảo chân dung người dùng';
  const assignmentType = type === 'quiz' ? 'quiz' : 'essay';
  const assignmentMeta = meta || 'Thiết kế UI/UX căn bản · Tự luận · 10 điểm';

  const [targetTab, setTargetTab] = useState<'class' | 'student'>('class');
  const storeClasses = useMockDbStore((s) => s.classes);
  const TARGET_CLASSES = LIVE
    ? storeClasses
        .filter((c) => c.status === 'active')
        .map((c) => ({ id: c.id, label: `${c.name} · ${c.code} · ${c.studentCount} sinh viên`, shortCode: c.code, students: c.studentCount, name: c.name }))
    : FIXTURE_TARGET_CLASSES.map((c) => ({ ...c, name: 'Thiết kế UI/UX căn bản' }));
  const [pickedClassIds, setSelectedClassIds] = useState<string[] | null>(LIVE ? null : ['cls-ux01', 'cls-rn02']);
  const selectedClassIds = pickedClassIds ?? TARGET_CLASSES.slice(0, 1).map((c) => c.id);
  const { data: classStudents } = useClassStudents(selectedClassIds[0]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(LIVE ? [] : ['stu-1', 'stu-2']);
  const [today] = useState(() => new Date().toISOString());
  const [openDate, setOpenDate] = useState(LIVE ? ddmmyyyy(today) : '10/10/2026');
  const [openTime, setOpenTime] = useState('08:00');
  const [dueDate, setDueDate] = useState(
    LIVE ? ddmmyyyy(new Date(new Date(today).getTime() + 7 * 86400_000).toISOString()) : '14/10/2026'
  );
  const [submitting, setSubmitting] = useState(false);
  const [dueTime, setDueTime] = useState('23:59');
  const [allowLate, setAllowLate] = useState(true);
  const [assignedSuccess, setAssignedSuccess] = useState(false);

  const dateInvalid = useMemo(() => {
    const openMs = parseDateDdMmYyyy(openDate);
    const dueMs = parseDateDdMmYyyy(dueDate);
    if (openMs === null || dueMs === null) return false;
    return dueMs < openMs;
  }, [openDate, dueDate]);

  const selectedClasses = useMemo(
    () => TARGET_CLASSES.filter((c) => selectedClassIds.includes(c.id)),
    [selectedClassIds, TARGET_CLASSES]
  );

  const totalStudents =
    targetTab === 'class'
      ? selectedClasses.reduce((sum, c) => sum + c.students, 0)
      : selectedStudentIds.length;

  const toggleClass = (id: string) => {
    setSelectedClassIds(
      selectedClassIds.includes(id) ? selectedClassIds.filter((item) => item !== id) : [...selectedClassIds, id]
    );
  };

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssign = async () => {
    if (dateInvalid) {
      showPreset('required', 'Hạn nộp phải sau ngày mở bài');
      return;
    }
    if (totalStudents === 0) {
      showPreset('required', 'Vui lòng chọn ít nhất 1 lớp hoặc sinh viên');
      return;
    }

    if (LIVE) {
      const opensAt = vnDateTime(openDate, openTime);
      const dueAt = vnDateTime(dueDate, dueTime);
      if (!opensAt || !dueAt || dueAt <= opensAt) {
        showPreset('required', 'Ngày giờ không hợp lệ (dd/mm/yyyy và HH:mm, hạn sau ngày mở)');
        return;
      }
      const draft = useQuizDraftStore.getState();
      if (assignmentType === 'quiz' && !draft.questions.length) {
        showPreset('required', 'Bài trắc nghiệm chưa có câu hỏi');
        return;
      }
      // Student targeting applies to the first selected class.
      const targets = targetTab === 'student' ? selectedClasses.slice(0, 1) : selectedClasses;
      setSubmitting(true);
      try {
        for (const cls of targets) {
          await createAssignmentRemote({
            classId: cls.id,
            title: assignmentTitle,
            instructions: assignmentMeta,
            kind: assignmentType,
            opensAt,
            dueAt,
            late: allowLate,
            duration: draft.duration,
            attemptsAllowed: draft.attempts,
            questions: assignmentType === 'quiz' ? draft.questions.map(toApiQuestion) : undefined,
            targetIds: targetTab === 'student' ? selectedStudentIds : undefined,
          });
        }
        if (assignmentType === 'quiz') draft.reset();
        await refreshAssignments();
      } catch (err) {
        showToast(err instanceof HttpClientError ? err.message : 'Không giao được bài.', 'error');
        return;
      } finally {
        setSubmitting(false);
      }
      showToast('Đã giao bài tới các lớp đã chọn', 'success');
      setAssignedSuccess(true);
      return;
    }

    for (const cls of selectedClasses) {
      createAssignment({
        classId: cls.id,
        className: `${cls.name} · ${cls.shortCode}`,
        title: assignmentTitle,
        type: assignmentType,
        dueDateLabel: `Hạn ${dueDate.slice(0, 5)} · ${dueTime}`,
        maxScore: 10,
        totalStudents: cls.students,
      });
    }

    showToast('Đã giao bài tới các lớp đã chọn', 'success');
    setAssignedSuccess(true);
  };

  // F075-S: Giao bài thành công matching Figma 759:21366
  if (assignedSuccess) {
    const classCodes = selectedClasses.map((c) => c.shortCode).join(', ') || 'UX01, UX02';
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
        <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
          <Pressable
            onPress={() => router.replace(ROUTES.LECTURER_ASSIGNMENTS.LIST)}
            className="h-[44px] w-[44px] items-start justify-center">
            <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
          </Pressable>
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Giao bài</Text>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 150, gap: 18 }}
          showsVerticalScrollIndicator={false}>
          <View className="h-[68px] w-[68px] items-center justify-center rounded-full bg-[#dbeafe]">
            <CheckCircle2 size={32} color={NetHocColors.primary} />
          </View>

          <View className="gap-1.5">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-[#0f172a]">
              Giao bài thành công
            </Text>
            <Text className="text-[14px] leading-[20px] text-[#475569]">
              Bài tập đã được giao cho các lớp đã chọn với cùng đề bài và rubric.
            </Text>
          </View>

          {/* Soft-blue Summary Card */}
          <View className="gap-3 rounded-[20px] bg-[#dbeafe] p-4">
            <View className="gap-1">
              <Text className="text-[17px] font-bold text-[#0f172a]">{assignmentTitle}</Text>
              <Text className="text-[12px] text-[#475569]">{assignmentMeta}</Text>
            </View>

            <View className="gap-2 pt-1">
              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#475569]">Lớp nhận bài</Text>
                <Text className="text-[13px] font-bold text-[#0f172a]">UI/UX · {classCodes}</Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#475569]">Mở bài</Text>
                <Text className="text-[13px] font-bold text-[#0f172a]">
                  {openTime} · {openDate}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#475569]">Hạn nộp</Text>
                <Text className="text-[13px] font-bold text-[#0f172a]">
                  {dueTime} · {dueDate}
                </Text>
              </View>
            </View>

            {allowLate ? (
              <Text className="pt-1 text-[13px] font-semibold text-[#2563eb]">
                Cho phép nộp muộn
              </Text>
            ) : null}
          </View>

          {/* Secondary Info Card */}
          <View className="gap-1 rounded-[16px] bg-[#dbeafe] p-4">
            <Text className="text-[14px] font-bold text-[#0f172a]">Theo dõi riêng theo lớp</Text>
            <Text className="text-[13px] leading-[19px] text-[#475569]">
              Xem tiến độ nộp bài và chấm điểm của {classCodes} trong mục Theo dõi nộp bài.
            </Text>
          </View>
        </ScrollView>

        <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
          <Pressable
            onPress={() =>
              router.replace({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.TRACKING,
                params: { id: 'lasg-1', title: assignmentTitle },
              })
            }
            className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Theo dõi nộp bài</Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace(ROUTES.LECTURER_ASSIGNMENTS.LIST)}
            className="h-[52px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
            <Text className="text-[14px] font-semibold text-[#2563eb]">Về bài đã giao</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Giao bài</Text>
        <Pressable
          onPress={() => {
            setDueDate(dateInvalid ? '14/10/2026' : '08/10/2026');
          }}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 140, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            Giao một lần, nhiều lớp.
          </Text>
          <Text className="text-[13px] text-[#475569]">
            Bước 3/3 · Bản cấu hình trước khi giao
          </Text>
        </View>

        {/* Summary Soft-blue Card */}
        <View className="gap-1 rounded-[18px] bg-[#dbeafe] p-4">
          <Text className="text-[17px] font-bold text-[#0f172a]">{assignmentTitle}</Text>
          <Text className="text-[13px] text-[#475569]">{assignmentMeta}</Text>
        </View>

        {/* Tabs: Theo lớp | Từng sinh viên */}
        <View className="flex-row border-b border-[#e2e8f0]">
          {(
            [
              { key: 'class', label: 'Theo lớp' },
              { key: 'student', label: 'Từng sinh viên' },
            ] as const
          ).map((t) => {
            const active = targetTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTargetTab(t.key)}
                className="relative h-[44px] flex-1 items-center justify-center">
                <Text
                  className={`text-[14px] ${
                    active ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
                  }`}>
                  {t.label}
                </Text>
                {active ? (
                  <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* Selection Card */}
        <View className="gap-3.5 rounded-[20px] bg-white p-4">
          <Text className="text-[15px] font-bold text-[#0f172a]">
            {targetTab === 'class'
              ? `Chọn lớp học phần · Đã chọn ${selectedClassIds.length}`
              : `Chọn sinh viên · Đã chọn ${selectedStudentIds.length}`}
          </Text>

          {targetTab === 'class'
            ? TARGET_CLASSES.map((cls) => {
                const checked = selectedClassIds.includes(cls.id);
                return (
                  <Pressable
                    key={cls.id}
                    onPress={() => toggleClass(cls.id)}
                    className="flex-row items-center gap-3 py-1">
                    <View
                      className={`h-[22px] w-[22px] items-center justify-center rounded-[6px] border ${
                        checked
                          ? 'border-[#2563eb] bg-white'
                          : 'border-[#64748b] bg-white'
                      }`}>
                      {checked ? <Check size={14} color={NetHocColors.primary} /> : null}
                    </View>
                    <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">
                      {cls.label}
                    </Text>
                  </Pressable>
                );
              })
            : classStudents.filter((s) => s.status === 'active').map((stu) => {
                const checked = selectedStudentIds.includes(stu.id);
                return (
                  <Pressable
                    key={stu.id}
                    onPress={() => toggleStudent(stu.id)}
                    className="flex-row items-center gap-3 py-1">
                    <View
                      className={`h-[22px] w-[22px] items-center justify-center rounded-[6px] border ${
                        checked ? 'border-[#2563eb] bg-[#2563eb]' : 'border-[#64748b] bg-white'
                      }`}>
                      {checked ? <Check size={14} color="#ffffff" /> : null}
                    </View>
                    <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">
                      {stu.name} · {stu.studentCode}
                    </Text>
                  </Pressable>
                );
              })}
        </View>

        <Pressable onPress={() => setTargetTab(targetTab === 'class' ? 'student' : 'class')}>
          <Text className="text-[14px] font-semibold text-[#2563eb]">
            {targetTab === 'class'
              ? 'Hoặc tìm và chọn từng sinh viên ›'
              : 'Quay lại chọn theo lớp học phần ›'}
          </Text>
        </Pressable>

        {/* Date Error Banner (F075 Lỗi · Hạn nộp trước ngày mở) */}
        {dateInvalid ? (
          <View className="flex-row items-center gap-2.5 rounded-[12px] bg-[#fee2e2] px-3.5 py-3">
            <Text className="text-[16px] font-bold text-[#b91c1c]">!</Text>
            <Text className="flex-1 text-[13px] font-semibold text-[#b91c1c]">
              Hạn nộp ({dueDate}) đang trước ngày mở bài ({openDate}). Hãy chỉnh lại trước khi giao.
            </Text>
          </View>
        ) : null}

        {/* Ngày mở bài * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Ngày mở bài *</Text>
          <View className="flex-row gap-2.5">
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Calendar size={16} color="#94a3b8" />
              <TextInput
                value={openDate}
                onChangeText={setOpenDate}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Clock size={16} color="#94a3b8" />
              <TextInput
                value={openTime}
                onChangeText={setOpenTime}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
          </View>
        </View>

        {/* Hạn nộp * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Hạn nộp *</Text>
          <View className="flex-row gap-2.5">
            <View
              className={`h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border bg-white px-3 ${
                dateInvalid ? 'border-[#b91c1c]' : 'border-[#e2e8f0]'
              }`}>
              <Calendar size={16} color={dateInvalid ? '#b91c1c' : '#94a3b8'} />
              <TextInput
                value={dueDate}
                onChangeText={setDueDate}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Clock size={16} color="#94a3b8" />
              <TextInput
                value={dueTime}
                onChangeText={setDueTime}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
          </View>
        </View>

        {/* Cho phép nộp muộn Switch */}
        <View className="gap-1.5 rounded-[14px] bg-white p-3.5">
          <View className="flex-row items-center gap-3">
            <Switch
              value={allowLate}
              onValueChange={setAllowLate}
              trackColor={{ false: '#cbd5e1', true: NetHocColors.primary }}
              thumbColor="#ffffff"
            />
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              Cho phép nộp muộn
            </Text>
          </View>
          <Text className="text-[12px] leading-[18px] text-[#475569]">
            Bài nộp sau hạn được đánh dấu Muộn. Giảng viên quyết định điểm khi chấm.
          </Text>
        </View>

        {/* Kiểm tra trước khi giao */}
        <View className="gap-1 rounded-[16px] bg-[#dbeafe] p-4">
          <Text className="text-[14px] font-bold text-[#0f172a]">Kiểm tra trước khi giao</Text>
          <Text className="text-[13px] leading-[19px] text-[#475569]">
            Mở {openDate.slice(0, 5)} · {openTime} → Hạn {dueDate.slice(0, 5)} · {dueTime}. Cùng
            đề bài và rubric cho {selectedClasses.map((c) => c.shortCode).join(', ') || 'lớp đã chọn'}
            ; theo dõi nộp và chấm riêng theo lớp.
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Bottom CTA */}
      <View className="gap-2 bg-[#f8fafc] px-5 pb-5 pt-2">
        <Text className="text-[12px] text-[#475569]">
          {targetTab === 'class' ? `${selectedClassIds.length} lớp · ` : ''}
          {totalStudents} sinh viên sẽ nhận thông báo
        </Text>
        <Pressable
          onPress={() => (submitting ? undefined : void handleAssign())}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">
            {targetTab === 'class'
              ? `Giao cho ${selectedClassIds.length} lớp · ${totalStudents} sinh viên`
              : `Giao cho ${totalStudents} sinh viên`}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
