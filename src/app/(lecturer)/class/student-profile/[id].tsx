import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Result } from '@/components/layout/Resource';
import { LecturerClassTabs } from '@/features/classes/components/LecturerClassTabs';
import { courseTitle, useClass } from '@/features/classes/services';
import type { ReportData } from '@/features/grades/Learning';
import { useResource, useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import { useToastStore } from '@/store';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { getInitials, INITIAL_CLASS_STUDENTS } from '@/features/lecturer/mockData';

const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

export default function LecturerStudentProfileScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LiveProfile />;
}
function DemoScreen() {
  const { id, classId } = useLocalSearchParams<{ id?: string; classId?: string }>();
  const classes = useMockDbStore((s) => s.classes);

  const student = useMemo(
    () => INITIAL_CLASS_STUDENTS.find((s) => s.id === id) ?? INITIAL_CLASS_STUDENTS[0],
    [id]
  );

  const cls = useMemo(
    () => classes.find((c) => c.id === classId) ?? classes[0],
    [classes, classId]
  );

  return <Profile student={student} classId={cls?.id ?? ''} name={cls?.name ?? ''} />;
}

function LiveProfile() {
  const { id, classId } = useLocalSearchParams<{ id: string; classId: string }>();
  const course = useClass(classId);
  const member = useResource<{
    student: { fullName: string; studentCode?: string | null };
    note: string;
  }>(`/classes/${classId}/enrollments/${id}`, !!id && !!classId);
  const report = useResource<ReportData>(`/classes/${classId}/report?studentId=${id}`, !!id && !!classId);
  if (!classId || !id) return <ScreenContainer><Text>Thiếu thông tin lớp học.</Text></ScreenContainer>;
  return <Result query={course}>{(cls) => <Result query={member}>{(profile) =>
    <Result query={report}>{({ rows }) => {
      const row = rows.find(r => r.student.id === id);
      if (!row) return <Text>Không tìm thấy sinh viên trong lớp.</Text>;
      const totalSessions = Object.values(row.counts).reduce((sum, n) => sum + n, 0);
      const attendedSessions = row.counts.present + row.counts.late;
      const submittedCount = row.grades.filter(g => g.submitted).length;
      const graded = row.grades.filter(g => g.score !== null).length;
      return <Profile key={classId + id} name={courseTitle(cls)} classId={classId}
        archived={cls.archived} student={{
          id, name: profile.student.fullName, studentCode: profile.student.studentCode ?? '',
          gpa: row.average, gpaNote: graded ? graded + ' bài đã chấm' : 'Chưa có điểm',
          attendedSessions, totalSessions,
          attendanceRate: totalSessions ? Math.round(100 * attendedSessions / totalSessions) : 0,
          totalAssignments: row.grades.length, submittedCount,
          missingAssignments: row.grades.length - submittedCount, privateNote: profile.note,
        }} />;
    }}</Result>
  }</Result>}</Result>;
}

type ProfileStudent = {
  id: string; name: string; studentCode: string; gpa: number | null; gpaNote: string;
  attendedSessions: number; totalSessions: number; attendanceRate: number;
  totalAssignments: number; submittedCount: number; missingAssignments: number; privateNote: string;
};
function Profile({ student, classId, name, archived = false }: {
  student: ProfileStudent; classId: string; name: string; archived?: boolean;
}) {
  const [draft, setDraft] = useState<string>();
  const show = useToastStore(s => s.show);
  const save = useWrite(`/classes/${classId}/enrollments/${student.id}/note`, () => {
    setDraft(undefined);
    show('Đã lưu ghi chú riêng.', 'success');
  }, 'patch');
  const chat = useWrite<{ id: string }>(`/classes/${classId}/conversations`, (conversation) =>
    router.push({ pathname: ROUTES.SHARED.CHAT_DIRECT, params: { id: conversation.id } }));
  const viewReport = () => router.push({
    pathname: ROUTES.LECTURER_REPORTS.STUDENT, params: { id: student.id, classId },
  });
  return (
    <ScreenContainer className="bg-white">
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Hồ sơ sinh viên</Text>
        <Pressable accessibilityLabel="Mở báo cáo" onPress={viewReport} className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Student Identity */}
        <View className="flex-row items-center min-h-[58px] gap-4">
          <View className="w-[40px] h-[40px] rounded-full bg-[#dbeafe] border border-[#e2e8f0] items-center justify-center">
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              {getInitials(student.name)}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-[24px] font-bold text-[#0f172a] leading-[34px]">
              {student.name}
            </Text>
            <Text className="font-sans text-[14px] text-[#475569]">
              {[name, student.studentCode].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>

        {/* Section Title */}
        <Text className="text-[19px] font-bold text-[#0f172a] leading-[23px]">Tổng quan học tập</Text>

        {/* Metric 1: ĐIỂM TRUNG BÌNH */}
        <View className="bg-white rounded-[20px] p-[18px] h-[100px] justify-between">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans text-[12px] text-[#475569]">ĐIỂM TRUNG BÌNH</Text>
            <Text className="font-sans text-[12px] text-[#2563eb]">{student.gpaNote}</Text>
          </View>
          <View className="flex-row items-baseline gap-1">
            <Text className="text-[24px] font-bold text-[#0f172a]">
              {student.gpa?.toFixed(1).replace('.', ',') ?? '—'}
            </Text>
            <Text className="font-sans text-[12px] text-[#475569]">/ 10</Text>
          </View>
          <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
            <View
              className="h-full rounded-full bg-[#2563eb]"
              style={{ width: `${Math.min(100, (student.gpa ?? 0) * 10)}%` }}
            />
          </View>
        </View>

        {/* Metric 2: CHUYÊN CẦN (interactive -> F084) */}
        <Pressable
          onPress={viewReport}
          className="bg-white rounded-[20px] p-[18px] h-[100px] justify-between"
        >
          <View className="flex-row items-center justify-between">
            <Text className="font-sans text-[12px] text-[#475569]">CHUYÊN CẦN</Text>
            <Text className="font-sans text-[12px] text-[#2563eb]">
              {student.attendedSessions}/{student.totalSessions} buổi
            </Text>
          </View>
          <Text className="text-[24px] font-bold text-[#0f172a]">
            {student.totalSessions ? student.attendanceRate + '%' : '—'}
          </Text>
          <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
            <View
              className="h-full rounded-full bg-[#2563eb]"
              style={{ width: `${student.attendanceRate}%` }}
            />
          </View>
        </Pressable>

        {/* Metric 3: BÀI CHƯA NỘP */}
        <View className="bg-white rounded-[20px] p-[18px] h-[100px] justify-between">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans text-[12px] text-[#475569]">BÀI CHƯA NỘP</Text>
            <Text className="font-sans text-[12px] text-[#2563eb]">
              {!student.totalAssignments ? 'Chưa có bài tập' : student.missingAssignments > 0 ? 'Cần nhắc nhở' : 'Hoàn thành tốt'}
            </Text>
          </View>
          <View className="flex-row items-baseline gap-1">
            <Text className="text-[24px] font-bold text-[#0f172a]">
              {student.missingAssignments}
            </Text>
            <Text className="font-sans text-[12px] text-[#475569]">bài</Text>
          </View>
          <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
            <View
              className="h-full rounded-full bg-[#2563eb]"
              style={{
                width: `${Math.round(
                  (student.submittedCount / Math.max(1, student.totalAssignments)) * 100
                )}%`,
              }}
            />
          </View>
        </View>

        {/* Private Note */}
        <View className="gap-2">
          <Text className="text-[14px] font-semibold text-[#0f172a]">
            Ghi chú riêng của giảng viên
          </Text>
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-[14px] min-h-[128px]">
            <TextInput
              accessibilityLabel="Ghi chú riêng của giảng viên"
              maxLength={1000}
              editable={!archived && !save.isPending}
              value={draft ?? student.privateNote}
              onChangeText={setDraft}
              multiline
              textAlignVertical="top"
              placeholder="Nhập ghi chú riêng về tiến độ học tập..."
              placeholderTextColor="#94a3b8"
              className="font-sans text-[14px] text-[#0f172a] leading-[20px] min-h-[100px]"
            />
          </View>
          <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">Chỉ mình bạn thấy</Text>
          {!APP_CONFIG.useMockApi && !archived && draft !== undefined && draft !== student.privateNote && (
            <Pressable disabled={save.isPending} onPress={() => save.mutate({ content: draft })}
              className="rounded-[12px] bg-primary-soft items-center py-3">
              <Text className="text-primary">{save.isPending ? 'Đang lưu…' : 'Lưu ghi chú riêng'}</Text>
            </Pressable>
          )}
          {save.error && <Text className="text-danger">{errorMessage(save.error)}</Text>}
        </View>

        {/* 2 Pill Actions matching Figma */}
        <View className="gap-3">
          {!archived && <Pressable disabled={chat.isPending}
            onPress={() => APP_CONFIG.useMockApi
              ? router.push({ pathname: ROUTES.SHARED.CHAT_DIRECT, params: { id: 'conv-1' } })
              : chat.mutate({ peerId: student.id })}
            className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">Nhắn tin</Text>
          </Pressable>}
          {chat.error && <Text className="text-danger">{errorMessage(chat.error)}</Text>}

          <Pressable
            onPress={viewReport}
            className="h-[52px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Xem báo cáo</Text>
          </Pressable>
        </View>
      </ScrollView>
      <LecturerClassTabs />
    </ScreenContainer>
  );
}
