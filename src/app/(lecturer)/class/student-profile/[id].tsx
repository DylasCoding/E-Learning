import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { APP_CONFIG } from '@/constants/config';
import { getInitials } from '@/features/lecturer/mockData';
import { saveStudentNote, useClassStudents, useStudentNote } from '@/features/live/lecturer';
import { remote } from '@/features/live/useLive';
import { openDirectConversation } from '@/mocks/remote';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

export default function LecturerStudentProfileScreen() {
  const { id, classId } = useLocalSearchParams<{ id?: string; classId?: string }>();
  const classes = useMockDbStore((s) => s.classes);

  const cls = useMemo(
    () => classes.find((c) => c.id === classId) ?? classes[0],
    [classes, classId]
  );
  const { data: students } = useClassStudents(cls?.id);
  const student = useMemo(() => students.find((s) => s.id === id) ?? students[0], [students, id]);
  const savedNote = useStudentNote(cls?.id, student?.id).data;
  const [draftNote, setPrivateNote] = useState<string | null>(null);
  const privateNote = draftNote ?? savedNote;
  const showToast = useToastStore((s) => s.show);

  const saveNote = () => {
    if (draftNote === null || draftNote === savedNote || !cls || !student) return;
    remote(
      () => saveStudentNote(cls.id, student.id, draftNote).then(() => showToast('Đã lưu ghi chú.', 'success')),
      'Không lưu được ghi chú.'
    );
  };

  const openChat = async () => {
    if (APP_CONFIG.useMockApi || !cls || !student) {
      router.push({ pathname: ROUTES.SHARED.CHAT_DIRECT, params: { id: 'conv-1' } });
      return;
    }
    try {
      const conversationId = await openDirectConversation(cls.id, student.id);
      router.push({ pathname: ROUTES.SHARED.CHAT_DIRECT, params: { id: conversationId } });
    } catch {
      showToast('Không mở được cuộc trò chuyện.', 'error');
    }
  };

  if (!student) return <SafeAreaView className="flex-1 bg-white" edges={['top']} />;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Hồ sơ sinh viên</Text>
        <View className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Student Identity */}
        <View className="flex-row items-center gap-4">
          <View className="w-[40px] h-[40px] rounded-full bg-[#dbeafe] border border-[#e2e8f0] items-center justify-center">
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              {getInitials(student.name)}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-[24px] font-bold text-[#0f172a] leading-[30px]">
              {student.name}
            </Text>
            <Text className="text-[14px] text-[#475569]">
              {cls ? `${cls.code} – ${cls.name}` : 'MAT101.01 – Toán cao cấp'} ·{' '}
              {student.studentCode}
            </Text>
          </View>
        </View>

        {/* Section Title */}
        <Text className="text-[19px] font-bold text-[#0f172a] mt-1">Tổng quan học tập</Text>

        {/* Metric 1: ĐIỂM TRUNG BÌNH */}
        <View className="bg-[#f8fafc] rounded-[20px] p-[18px] h-[100px] justify-between">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] text-[#475569]">ĐIỂM TRUNG BÌNH</Text>
            <Text className="text-[12px] text-[#2563eb]">{student.gpaNote}</Text>
          </View>
          <View className="flex-row items-baseline gap-1">
            <Text className="text-[24px] font-bold text-[#0f172a]">
              {student.gpa.toFixed(1).replace('.', ',')}
            </Text>
            <Text className="text-[12px] text-[#475569]">/ 10</Text>
          </View>
          <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
            <View
              className="h-full rounded-full bg-[#2563eb]"
              style={{ width: `${Math.min(100, student.gpa * 10)}%` }}
            />
          </View>
        </View>

        {/* Metric 2: CHUYÊN CẦN (interactive -> F084) */}
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_REPORTS.STUDENT,
              params: { id: student.id, classId: cls?.id ?? 'cls-ux01' },
            })
          }
          className="bg-[#f8fafc] rounded-[20px] p-[18px] h-[100px] justify-between"
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] text-[#475569]">CHUYÊN CẦN</Text>
            <Text className="text-[12px] text-[#2563eb]">
              {student.attendedSessions}/{student.totalSessions} buổi
            </Text>
          </View>
          <Text className="text-[24px] font-bold text-[#0f172a]">
            {student.attendanceRate}%
          </Text>
          <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
            <View
              className="h-full rounded-full bg-[#2563eb]"
              style={{ width: `${student.attendanceRate}%` }}
            />
          </View>
        </Pressable>

        {/* Metric 3: BÀI CHƯA NỘP */}
        <View className="bg-[#f8fafc] rounded-[20px] p-[18px] h-[100px] justify-between">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] text-[#475569]">BÀI CHƯA NỘP</Text>
            <Text className="text-[12px] text-[#2563eb]">
              {student.missingAssignments > 0 ? 'Cần nhắc nhở' : 'Hoàn thành tốt'}
            </Text>
          </View>
          <View className="flex-row items-baseline gap-1">
            <Text className="text-[24px] font-bold text-[#0f172a]">
              {student.missingAssignments}
            </Text>
            <Text className="text-[12px] text-[#475569]">bài</Text>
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
        <View className="gap-2 mt-1">
          <Text className="text-[14px] font-semibold text-[#0f172a]">
            Ghi chú riêng của giảng viên
          </Text>
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-[14px] min-h-[128px]">
            <TextInput
              value={privateNote}
              onChangeText={setPrivateNote}
              onBlur={saveNote}
              multiline
              textAlignVertical="top"
              placeholder="Nhập ghi chú riêng về tiến độ học tập..."
              placeholderTextColor="#94a3b8"
              className="text-[14px] text-[#0f172a] leading-[20px] min-h-[100px]"
            />
          </View>
          <Text className="text-[12px] text-[#475569]">Chỉ mình bạn thấy</Text>
        </View>

        {/* 2 Pill Actions matching Figma */}
        <View className="gap-3 mt-1">
          <Pressable
            onPress={() => void openChat()}
            className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">Nhắn tin</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_REPORTS.STUDENT,
                params: { id: student.id, classId: cls?.id ?? 'cls-ux01' },
              })
            }
            className="h-[52px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Xem báo cáo</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
