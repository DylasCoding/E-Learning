import { LearningView } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertCircle, Calendar } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

type RangeMode = 'week' | 'month' | 'semester' | 'custom';

const RANGE_PRESETS: Record<
  RangeMode,
  {
    dateLabel: string;
    avgScore: string;
    avgDelta: string;
    submittedPct: string;
    submittedDelta: string;
    attendancePct: string;
    attendanceDelta: string;
    viewedPct: string;
    viewedDelta: string;
    points: string;
  }
> = {
  week: {
    dateLabel: '07–14/10/2026',
    avgScore: '7,9',
    avgDelta: '↑ Tăng 0,2 · trước 7,7',
    submittedPct: '94%',
    submittedDelta: '↑ 3 điểm % · trước 91%',
    attendancePct: '95,0%',
    attendanceDelta: '↑ 1,25 điểm % · trước 93,75%',
    viewedPct: '81%',
    viewedDelta: '↑ 5 điểm % · trước 76%',
    points: '10,66 100,52 190,46 280,36',
  },
  month: {
    dateLabel: '01–31/10/2026',
    avgScore: '7,7',
    avgDelta: '↑ Tăng 0,4 · trước 7,3',
    submittedPct: '90%',
    submittedDelta: '↑ 4 điểm % · trước 86%',
    attendancePct: '92,5%',
    attendanceDelta: '↑ 2 điểm % · trước 90,5%',
    viewedPct: '76%',
    viewedDelta: '↑ 4 điểm % · trước 72%',
    points: '10,74 100,62 190,54 280,44',
  },
  semester: {
    dateLabel: '01/09–14/10/2026',
    avgScore: '7,6',
    avgDelta: '↑ Tăng 0,5 · đầu kỳ 7,1',
    submittedPct: '89%',
    submittedDelta: '↑ 5 điểm % · trước 84%',
    attendancePct: '93,1%',
    attendanceDelta: '↑ 1,9 điểm % · trước 91,2%',
    viewedPct: '75%',
    viewedDelta: '↑ 7 điểm % · trước 68%',
    points: '10,80 100,68 190,58 280,48',
  },
  custom: {
    dateLabel: '05–14/10/2026',
    avgScore: '7,8',
    avgDelta: '↑ Tăng 0,3 · trước 7,5',
    submittedPct: '92%',
    submittedDelta: '↑ 4 điểm % · trước 88%',
    attendancePct: '93,75%',
    attendanceDelta: '↑ 2,5 điểm % · trước 91,25%',
    viewedPct: '78%',
    viewedDelta: '↑ 6 điểm % · trước 72%',
    points: '10,72 100,58 190,50 280,40',
  },
};

/**
 * F083 — Tổng quan lớp học (Mặc định + BottomSheet Chọn khoảng thời gian)
 */
export default function ClassReportOverviewScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LearningView report />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const showToast = useToastStore((s) => s.show);

  const [range, setRange] = useState<RangeMode>('custom');
  const [customSheetOpen, setCustomSheetOpen] = useState(false);
  const [startDate, setStartDate] = useState('05/10/2026');
  const [endDate, setEndDate] = useState('14/10/2026');
  const [appliedDateLabel, setAppliedDateLabel] = useState('05–14/10/2026');

  const classId = id || 'cls-ux01';
  const metrics = RANGE_PRESETS[range];
  const displayRange = range === 'custom' ? appliedDateLabel : metrics.dateLabel;

  const handleApplyRange = () => {
    setRange('custom');
    setAppliedDateLabel(`${startDate.slice(0, 2)}–${endDate}`);
    setCustomSheetOpen(false);
    showToast(`Đã áp dụng khoảng thời gian ${startDate} – ${endDate}`, 'success');
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}>
        {/* Top White Header Transition Block matching Figma F083 */}
        <View className="bg-white pb-5">
          <View className="h-[48px] justify-center px-5">
            <Pressable
              onPress={() => router.back()}
              className="h-[40px] w-[40px] items-start justify-center">
              <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
            </Pressable>
          </View>

          <View className="flex-row items-center justify-between px-5 pt-1">
            <View className="flex-1 pr-3">
              <Text className="text-[24px] font-bold tracking-[-0.5px] text-[#0f172a]">
                Báo cáo lớp MAT101.01
              </Text>
              <Text className="mt-0.5 text-[14px] text-[#475569]">
                Toán cao cấp · 40 sinh viên · Cô Trân
              </Text>
            </View>
            <View className="h-[44px] w-[44px] items-center justify-center rounded-full border-2 border-[#bfdbfe] bg-[#dbeafe]">
              <Text className="text-[14px] font-bold text-[#2563eb]">CT</Text>
            </View>
          </View>

          {/* Summary Inset Card -> F086 Xuất báo cáo */}
          <Pressable
            onPress={() =>
              router.push({ pathname: ROUTES.LECTURER_REPORTS.EXPORT, params: { id: classId } })
            }
            className="mx-5 mt-4 gap-2 rounded-[20px] bg-white p-4"
            style={{
              shadowColor: '#0f172a',
              shadowOpacity: 0.05,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 2,
            }}>
            <View className="flex-row items-center justify-between">
              <Text className="text-[12px] font-medium text-[#475569]">
                TỔNG QUAN · {displayRange}
              </Text>
              <Text className="text-[12px] font-semibold text-[#2563eb]">Xuất báo cáo →</Text>
            </View>
            <View className="flex-row items-baseline gap-1">
              <Text className="text-[26px] font-bold text-[#0f172a]">{metrics.avgScore}</Text>
              <Text className="text-[13px] text-[#475569]">/ 10</Text>
            </View>
            <View className="h-[6px] overflow-hidden rounded-full bg-[#e2e8f0]">
              <View className="h-full w-[78%] rounded-full bg-[#2563eb]" />
            </View>
          </Pressable>
        </View>

        <View className="gap-4 px-5 pt-4">
          {/* 4-way Segmented Range Control matching Figma */}
          <View className="flex-row rounded-[16px] border border-[#e2e8f0] bg-white p-1">
            {(
              [
                { key: 'week', label: 'Tuần' },
                { key: 'month', label: 'Tháng' },
                { key: 'semester', label: 'Học kỳ' },
                { key: 'custom', label: 'Tùy chọn' },
              ] as const
            ).map((opt) => {
              const active = range === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    if (opt.key === 'custom') {
                      setCustomSheetOpen(true);
                    } else {
                      setRange(opt.key);
                    }
                  }}
                  className={`h-[40px] flex-1 items-center justify-center rounded-[12px] ${
                    active ? 'bg-[#2563eb]' : 'bg-transparent'
                  }`}>
                  <Text
                    className={`text-[13px] font-semibold ${
                      active ? 'text-white' : 'text-[#0f172a]'
                    }`}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 2x2 KPI Grid */}
          <View className="gap-3">
            <View className="flex-row gap-3">
              <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
                <Text className="text-[12px] text-[#475569]">Điểm TB lớp</Text>
                <Text className="text-[24px] font-bold text-[#0f172a]">
                  {metrics.avgScore} / 10
                </Text>
                <Text className="text-[12px] text-[#475569]">{metrics.avgDelta}</Text>
              </View>
              <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
                <Text className="text-[12px] text-[#475569]">Bài đã nộp</Text>
                <Text className="text-[24px] font-bold text-[#0f172a]">
                  {metrics.submittedPct}
                </Text>
                <Text className="text-[12px] text-[#475569]">{metrics.submittedDelta}</Text>
              </View>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
                <Text className="text-[12px] text-[#475569]">Chuyên cần</Text>
                <Text className="text-[24px] font-bold text-[#0f172a]">
                  {metrics.attendancePct}
                </Text>
                <Text className="text-[12px] leading-[16px] text-[#475569]">
                  {metrics.attendanceDelta}
                </Text>
              </View>
              <View className="flex-1 gap-1.5 rounded-[20px] bg-white p-4">
                <Text className="text-[12px] text-[#475569]">Bài đã xem</Text>
                <Text className="text-[24px] font-bold text-[#0f172a]">{metrics.viewedPct}</Text>
                <Text className="text-[12px] text-[#475569]">{metrics.viewedDelta}</Text>
              </View>
            </View>
          </View>

          {/* At-Risk Alert Banner -> F085 */}
          <Pressable
            onPress={() =>
              router.push({ pathname: ROUTES.LECTURER_REPORTS.AT_RISK, params: { id: classId } })
            }
            className="flex-row items-center gap-3 rounded-[16px] bg-[#dbeafe] px-4 py-3">
            <AlertCircle size={20} color="#475569" />
            <Text className="flex-1 text-[14px] font-bold text-[#0f172a]">
              3 sinh viên cần chú ý
            </Text>
            <View className="h-[36px] items-center justify-center rounded-full bg-white px-4">
              <Text className="text-[13px] font-bold text-[#2563eb]">Xem →</Text>
            </View>
          </Pressable>

          {/* Line Chart Card: Điểm TB lớp theo thời gian */}
          <View className="gap-3 rounded-[20px] bg-white p-4">
            <View className="gap-0.5">
              <Text className="text-[17px] font-bold text-[#0f172a]">
                Điểm TB lớp theo thời gian
              </Text>
              <Text className="text-[12px] text-[#475569]">{displayRange} · thang điểm 10</Text>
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
                  <Polyline
                    points={metrics.points}
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Circle cx="280" cy="40" r="4.5" fill="#2563eb" />
                </Svg>
                <View className="flex-row justify-between pt-1">
                  <Text className="text-[11px] text-[#64748b]">05/10</Text>
                  <Text className="text-[11px] text-[#64748b]">08/10</Text>
                  <Text className="text-[11px] text-[#64748b]">11/10</Text>
                  <Text className="text-[11px] text-[#64748b]">14/10</Text>
                </View>
              </View>
            </View>

            <Text className="text-[12px] text-[#475569]">
              150/160 lượt có mặt · 4 buổi từ 05–14/10. Chỉ tính có mặt; không tính trễ hoặc có
              phép.
            </Text>
          </View>

          {/* Student Report Quick Link -> F084 */}
          <View className="gap-2.5">
            <Text className="text-[17px] font-bold text-[#0f172a]">Báo cáo sinh viên</Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: ROUTES.LECTURER_REPORTS.STUDENT,
                  params: { id: 'stu-1', classId },
                })
              }
              className="flex-row items-center gap-3 rounded-[20px] bg-white p-4">
              <View className="h-[42px] w-[42px] items-center justify-center rounded-full bg-[#dbeafe]">
                <Text className="text-[13px] font-bold text-[#2563eb]">MA</Text>
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[15px] font-bold text-[#0f172a]">Nguyễn Minh Anh</Text>
                <Text className="text-[12px] font-semibold text-[#2563eb]">
                  8,5/10 · Học kỳ I · Xem báo cáo →
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* F083 Custom Date Range BottomSheet matching Figma 759:23196 */}
      <BottomSheet
        visible={customSheetOpen}
        title="Chọn khoảng thời gian"
        onClose={() => setCustomSheetOpen(false)}>
        <View className="gap-3.5 pb-3">
          <Text className="text-[13px] text-[#475569]">Báo cáo lớp MAT101.01 – Toán cao cấp</Text>

          <View className="gap-1.5">
            <Text className="text-[13px] font-bold text-[#0f172a]">Ngày bắt đầu</Text>
            <View className="h-[48px] flex-row items-center gap-2.5 rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
              <Calendar size={16} color="#64748b" />
              <TextInput
                value={startDate}
                onChangeText={setStartDate}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-bold text-[#0f172a]">Ngày kết thúc</Text>
            <View className="h-[48px] flex-row items-center gap-2.5 rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
              <Calendar size={16} color="#64748b" />
              <TextInput
                value={endDate}
                onChangeText={setEndDate}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
          </View>

          <View className="flex-row gap-2">
            {(
              [
                { label: '7 ngày', start: '07/10/2026', end: '14/10/2026' },
                { label: 'Tháng này', start: '01/10/2026', end: '14/10/2026' },
                { label: 'Học kỳ', start: '01/09/2026', end: '14/10/2026' },
              ] as const
            ).map((chip) => (
              <Pressable
                key={chip.label}
                onPress={() => {
                  setStartDate(chip.start);
                  setEndDate(chip.end);
                }}
                className="h-[36px] items-center justify-center rounded-full border border-[#e2e8f0] bg-white px-4">
                <Text className="text-[13px] font-semibold text-[#0f172a]">{chip.label}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={handleApplyRange}
            className="mt-1 h-[50px] items-center justify-center rounded-[12px] bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Áp dụng</Text>
          </Pressable>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
