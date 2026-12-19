import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Line, Polyline } from 'react-native-svg';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { getInitials } from '@/features/lecturer/mockData';
import { ddmm } from '@/features/live/format';
import { scorePoints, useClassReport, useClassStudents } from '@/features/live/lecturer';
import { useMockDbStore } from '@/mocks/db';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const PERIOD_OPTIONS = APP_CONFIG.useMockApi
  ? (['01/09–14/10/2026', '05/10–14/10/2026', 'Tháng 9/2026'] as const)
  : (['Toàn học kỳ'] as const);

const FOLLOW_UP_ITEMS = [
  { id: 'f1', title: 'Khảo sát hàm số', meta: 'Hạn 08/10/2026 · 18:00', status: 'Chưa nộp', tone: 'error' as const },
  { id: 'f2', title: 'Bài tập đồ thị parabol', meta: 'Hạn 12/10/2026 · 18:00', status: 'Chưa nộp', tone: 'error' as const },
  { id: 'f3', title: 'Luyện tập tọa độ đỉnh', meta: 'Hạn 05/10 · Đã nộp 06/10', status: 'Nộp trễ', tone: 'warning' as const },
];

/**
 * F084 — Báo cáo sinh viên (Mặc định matching Figma 759:23257)
 */
export default function StudentDetailReportScreen() {
  const { id, classId } = useLocalSearchParams<{ id?: string; classId?: string }>();
  const [periodIdx, setPeriodIdx] = useState(0);

  const classes = useMockDbStore((s) => s.classes);
  const cls = classes.find((c) => c.id === classId) ?? classes.find((c) => c.status === 'active');
  const { data: students } = useClassStudents(cls?.id);
  const { data: report } = useClassReport(cls?.id);
  const live = !APP_CONFIG.useMockApi;

  // Released scores in order, the class average per item, and work still to follow up.
  const reportRow = report?.rows.find((r) => r.student.id === id);
  const graded = (reportRow?.grades ?? []).filter((g) => g.score !== null && g.gradedAt);
  const classAverage = graded.map((g) => {
    const all = (report?.rows ?? [])
      .map((r) => r.grades.find((x) => x.id === g.id)?.score)
      .filter((v): v is number => typeof v === 'number');
    return all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
  });
  const studentLine = live ? scorePoints(graded.map((g) => g.score ?? 0)) : '8,62 98,44 190,38 282,32';
  const classLine = live ? scorePoints(classAverage) : '8,72 98,64 190,60 282,52';
  const axisLabels = live
    ? graded.length
      ? [graded[0], graded[Math.floor(graded.length / 3)], graded[Math.floor((2 * graded.length) / 3)], graded.at(-1)!].map((g) => ddmm(g.gradedAt!))
      : ['', '', '', '']
    : ['01/09', '15/09', '01/10', '14/10'];
  const followUps = live
    ? (reportRow?.grades ?? [])
        .filter((g) => !g.submitted)
        .map((g) => ({ id: g.id, title: g.title, meta: g.kind === 'quiz' ? 'Trắc nghiệm' : 'Tự luận', status: 'Chưa nộp', tone: 'error' as const }))
    : FOLLOW_UP_ITEMS;

  const student = useMemo(
    () => students.find((s) => s.id === id) ?? students[0],
    [students, id]
  );
  if (!student) return null;

  const openStudentProfile = () => {
    router.push({
      pathname: ROUTES.LECTURER_CLASS.STUDENT_PROFILE,
      params: { id: student.id, classId: classId || 'cls-ux01' },
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-white px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Báo cáo sinh viên</Text>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Student Identity Header */}
        <Pressable onPress={openStudentProfile} className="flex-row items-center gap-3">
          <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#dbeafe]">
            <Text className="text-[14px] font-bold text-[#0f172a]">
              {getInitials(student.name)}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-[19px] font-bold text-[#0f172a]">{student.name}</Text>
            <Text className="text-[13px] text-[#475569]">
              MAT101.01 – Toán cao cấp · Hồ sơ sinh viên →
            </Text>
          </View>
        </Pressable>

        {/* Period Dropdown */}
        <Pressable
          onPress={() => setPeriodIdx((i) => (i + 1) % PERIOD_OPTIONS.length)}
          className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-4">
          <Text className="text-[14px] text-[#475569]">{PERIOD_OPTIONS[periodIdx]}</Text>
          <ChevronDown size={18} color={NetHocColors.primary} />
        </Pressable>

        {/* 2x2 KPI Cards */}
        <View className="gap-3">
          <View className="flex-row gap-3">
            <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
              <Text className="text-[12px] text-[#475569]">Điểm trung bình</Text>
              <Text className="text-[24px] font-bold text-[#0f172a]">
                {student.gpa.toFixed(1).replace('.', ',')} / 10
              </Text>
              <Text className="text-[12px] text-[#475569]">↑ 0,9 điểm từ 01/09</Text>
            </View>
            <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
              <Text className="text-[12px] text-[#475569]">Chuyên cần</Text>
              <Text className="text-[24px] font-bold text-[#0f172a]">
                {student.attendanceRate}%
              </Text>
              <Text className="text-[12px] text-[#475569]">
                {student.attendedSessions}/{student.totalSessions} buổi có mặt
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
              <Text className="text-[12px] text-[#475569]">Nộp trễ</Text>
              <Text className="text-[24px] font-bold text-[#0f172a]">1 bài</Text>
              <Text className="text-[12px] text-[#475569]">Đã nộp · 06/10</Text>
            </View>
            <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
              <Text className="text-[12px] text-[#475569]">Chưa nộp</Text>
              <Text className="text-[24px] font-bold text-[#0f172a]">
                {student.missingAssignments} bài
              </Text>
              <Text className="text-[12px] text-[#475569]">Cần hỗ trợ hoàn tất</Text>
            </View>
          </View>
        </View>

        {/* Dual-line Comparison Chart: Điểm sinh viên và lớp */}
        <View className="gap-3 rounded-[20px] bg-white p-4">
          <View className="gap-0.5">
            <Text className="text-[17px] font-bold text-[#0f172a]">Điểm sinh viên và lớp</Text>
            <Text className="text-[12px] text-[#475569]">
              {PERIOD_OPTIONS[periodIdx]} · thang điểm 10
            </Text>
          </View>

          <View className="flex-row items-center gap-2 pt-1">
            <View className="h-[100px] justify-between py-1">
              <Text className="text-[11px] text-[#64748b]">10</Text>
              <Text className="text-[11px] text-[#64748b]">8</Text>
              <Text className="text-[11px] text-[#64748b]">6</Text>
            </View>
            <View className="flex-1">
              <Svg width="100%" height={100} viewBox="0 0 290 100">
                <Line x1="0" y1="12" x2="290" y2="12" stroke="#e2e8f0" strokeWidth="1" />
                <Line x1="0" y1="50" x2="290" y2="50" stroke="#e2e8f0" strokeWidth="1" />
                <Line x1="0" y1="88" x2="290" y2="88" stroke="#e2e8f0" strokeWidth="1" />
                {/* Class average line */}
                <Polyline
                  points={classLine}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Student line */}
                <Polyline
                  points={studentLine}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <View className="flex-row justify-between pt-1">
                {axisLabels.map((label, i) => (
                  <Text key={i} className="text-[11px] text-[#64748b]">
                    {label}
                  </Text>
                ))}
              </View>
            </View>
          </View>

          {/* Chart Legend */}
          <View className="flex-row items-center gap-5 pt-1">
            <View className="flex-row items-center gap-2">
              <View className="h-[3px] w-[18px] rounded-full bg-[#2563eb]" />
              <Text className="text-[12px] font-medium text-[#0f172a]">
                {student.name.split(' ').slice(-2).join(' ')} ·{' '}
                {student.gpa.toFixed(1).replace('.', ',')}
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <View className="h-[3px] w-[18px] rounded-full bg-[#38bdf8]" />
              <Text className="text-[12px] font-medium text-[#0f172a]">Lớp · 7,8</Text>
            </View>
          </View>
        </View>

        {/* Bài cần theo dõi */}
        <View className="gap-2.5">
          <Text className="text-[18px] font-bold text-[#0f172a]">Bài cần theo dõi</Text>
          {followUps.map((item) => (
            <View
              key={item.id}
              className="flex-row items-center justify-between rounded-[16px] bg-white p-4">
              <View className="flex-1 gap-0.5 pr-3">
                <Text className="text-[15px] font-bold text-[#0f172a]">{item.title}</Text>
                <Text className="text-[12px] text-[#475569]">{item.meta}</Text>
              </View>
              <View
                className={`rounded-full px-3 py-1 ${
                  item.tone === 'error' ? 'bg-[#fee2e2]' : 'bg-[#fef3c7]'
                }`}>
                <Text
                  className={`text-[12px] font-bold ${
                    item.tone === 'error' ? 'text-[#b91c1c]' : 'text-[#a45309]'
                  }`}>
                  {item.status}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Bottom CTA: Hồ sơ sinh viên -> F058 */}
        <Pressable
          onPress={openStudentProfile}
          className="mt-1 h-[52px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
          <Text className="text-[14px] font-semibold text-[#2563eb]">Hồ sơ sinh viên →</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
