import { WorkForm } from '@/features/assignments';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, Check, CheckCircle2, Clock } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { INITIAL_CLASS_STUDENTS } from '@/features/lecturer/mockData';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

import { parseLocalDate } from '@/utils/date';
import { useAuthStore } from '@/store/useAuthStore';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

/**
 * F075 (Giao bài: Chọn nhiều lớp & Lỗi hạn nộp trước ngày mở) + F075-S (Giao bài thành công)
 */
export default function AssignToClassesScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <WorkForm />;
}
function DemoScreen() {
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
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(['cls-ux01', 'cls-rn02']);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(['stu-1', 'stu-2']);
  const [openDate, setOpenDate] = useState('10/10/2026');
  const [openTime, setOpenTime] = useState('08:00');
  const [dueDate, setDueDate] = useState('14/10/2026');
  const [dueTime, setDueTime] = useState('23:59');
  const [allowLate, setAllowLate] = useState(true);
  const [assignedSuccess, setAssignedSuccess] = useState(false);

  const owner = useAuthStore(s => s.user?.id);
  const classes = useMockDbStore(s => s.classes);
  const targets = useMemo(() => classes.filter(c => c.lecturerId === owner && c.status === 'active')
    .map(c => ({ id: c.id, label: c.name, shortCode: c.code, students: c.studentCount })), [classes, owner]);
  const dateInvalid = useMemo(() => {
    const openMs = parseLocalDate(openDate, openTime);
    const dueMs = parseLocalDate(dueDate, dueTime);
    if (openMs === null || dueMs === null) return true;
    return dueMs <= openMs;
  }, [openDate, dueDate, openTime, dueTime]);

  const selectedClasses = useMemo(
    () => targets.filter((c) => targetTab === 'student' ? c.id === 'cls-ux01' : selectedClassIds.includes(c.id)),
    [selectedClassIds, targetTab, targets]
  );

  const totalStudents =
    targetTab === 'class'
      ? selectedClasses.reduce((sum, c) => sum + c.students, 0)
      : selectedStudentIds.length;

  const toggleClass = (id: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssign = () => {
    if (dateInvalid) {
      showPreset('required', 'Hạn nộp phải sau ngày mở bài');
      return;
    }
    if (!selectedClasses.length || !totalStudents || (targetTab === 'student' && selectedStudentIds.some(id => !INITIAL_CLASS_STUDENTS.some(s => s.id === id && s.status === 'active')))) {
      showPreset('required', 'Vui lòng chọn ít nhất 1 lớp hoặc sinh viên');
      return;
    }

    for (const cls of selectedClasses) {
      createAssignment({
        classId: cls.id,
        className: `Thiết kế UI/UX căn bản · ${cls.shortCode}`,
        title: assignmentTitle,
        type: assignmentType,
        dueDateLabel: `Hạn ${dueDate.slice(0, 5)} · ${dueTime}`,
        maxScore: 10,
        targetIds: targetTab === 'student' ? selectedStudentIds : undefined,
        totalStudents: targetTab === 'student' ? selectedStudentIds.length : cls.students,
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
            ? targets.map((cls) => {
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
            : INITIAL_CLASS_STUDENTS.filter((s) => s.status === 'active').map((stu) => {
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
          onPress={handleAssign}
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
