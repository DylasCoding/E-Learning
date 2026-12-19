import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { ddmmyyyy, hhmm } from '@/features/live/format';
import { useSubmissionTracking } from '@/features/live/lecturer';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

type TrackingTab = 'submitted' | 'missing' | 'late';

/**
 * F076 — Theo dõi nộp bài (Mặc định · Tab Chưa nộp + TOAST remind)
 */
export default function AssignmentTrackingScreen() {
  const { id, title } = useLocalSearchParams<{ id?: string; title?: string }>();
  const live = !APP_CONFIG.useMockApi;
  const { data: tracking } = useSubmissionTracking(id);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const [activeTab, setActiveTab] = useState<TrackingTab>('missing');
  const [remindedIds, setRemindedIds] = useState<string[]>([]);

  const assignmentTitle = title || tracking[0]?.assignmentTitle || 'Phác thảo chân dung người dùng';

  const uxSubmissions = useMemo(
    () => (live ? tracking : tracking.filter((s) => s.assignmentId === 'lasg-1')),
    [tracking, live]
  );

  const rows = useMemo(() => {
    if (activeTab === 'missing') return uxSubmissions.filter((s) => s.status === 'missing');
    if (activeTab === 'late') return uxSubmissions.filter((s) => s.status === 'late');
    return uxSubmissions.filter((s) => s.status === 'submitted' || s.status === 'graded' || s.status === 'returned');
  }, [activeTab, uxSubmissions]);

  // Counts for the summary card and tabs (fixture figures describe a class of 40).
  const total = uxSubmissions.length;
  const missingCount = uxSubmissions.filter((s) => s.status === 'missing').length;
  const lateCount = uxSubmissions.filter((s) => s.status === 'late').length;
  const gradedCount = uxSubmissions.filter((s) => s.status === 'graded' || s.status === 'returned').length;
  const submittedCount = total - missingCount;
  const stats = live
    ? {
        meta: tracking[0] ? `${tracking[0].courseLabel}${tracking[0].dueAt ? ` · Hạn ${ddmmyyyy(tracking[0].dueAt)}, ${hhmm(tracking[0].dueAt)}` : ''}` : '',
        pill: tracking[0] ? `${tracking[0].classCode} · ${total} sinh viên` : '',
        submitted: `${submittedCount}/${total}`,
        pending: String(submittedCount - gradedCount),
        graded: String(gradedCount),
        breakdown: `${submittedCount} bài = ${submittedCount - lateCount} đúng hạn + ${lateCount} nộp muộn`,
        tabs: { submitted: submittedCount - lateCount, missing: missingCount, late: lateCount },
      }
    : {
        meta: 'Thiết kế UI/UX căn bản · Hạn 14/10/2026, 23:59',
        pill: 'UI/UX · UX01 · 40 sinh viên',
        submitted: '32/40',
        pending: '12',
        graded: '20',
        breakdown: '32 bài = 29 đúng hạn + 3 nộp muộn',
        tabs: { submitted: 29, missing: 8, late: 3 },
      };

  const handleRemindOne = (studentId: string, studentName: string) => {
    setRemindedIds((prev) => (prev.includes(studentId) ? prev : [...prev, studentId]));
    showToast(`Đã gửi nhắc nhở tới ${studentName}`, 'success');
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Theo dõi nộp bài</Text>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            {assignmentTitle}
          </Text>
          <Text className="text-[13px] text-[#475569]">
            {stats.meta}
          </Text>
        </View>

        {/* Class Pill */}
        <View className="self-start flex-row items-center gap-2 rounded-full bg-[#dbeafe] px-4 py-2">
          <Text className="text-[13px] font-semibold text-[#2563eb]">
            {stats.pill}
          </Text>
          <ChevronDown size={14} color={NetHocColors.primary} />
        </View>

        {/* Soft-blue 3-Metric Summary Card */}
        <View className="gap-3 rounded-[20px] bg-[#dbeafe] p-4">
          <View className="flex-row">
            <View className="flex-1 gap-0.5">
              <Text className="text-[24px] font-bold text-[#2563eb]">{stats.submitted}</Text>
              <Text className="text-[12px] text-[#475569]">Đã nộp</Text>
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[24px] font-bold text-[#2563eb]">{stats.pending}</Text>
              <Text className="text-[12px] text-[#475569]">Chờ chấm</Text>
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[24px] font-bold text-[#2563eb]">{stats.graded}</Text>
              <Text className="text-[12px] text-[#475569]">Đã chấm</Text>
            </View>
          </View>
          <Text className="text-[12px] text-[#475569]">
            {stats.breakdown}
          </Text>
        </View>

        {/* 3 Underline Tabs */}
        <View className="flex-row border-b border-[#e2e8f0]">
          {(
            [
              { key: 'submitted', label: `Đã nộp · ${stats.tabs.submitted}` },
              { key: 'missing', label: `Chưa nộp · ${stats.tabs.missing}` },
              { key: 'late', label: `Nộp muộn · ${stats.tabs.late}` },
            ] as const
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                className="relative h-[44px] flex-1 items-center justify-center">
                <Text
                  className={`text-[13px] ${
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

        {/* Context Banner */}
        {activeTab === 'missing' ? (
          <View className="gap-1 rounded-[16px] bg-[#dbeafe] p-4">
            <Text className="text-[14px] font-bold text-[#0f172a]">
              8 sinh viên cần được nhắc
            </Text>
            <Text className="text-[13px] leading-[19px] text-[#475569]">
              Đã quá hạn 2 ngày. Nộp muộn vẫn được phép; thông báo chỉ gửi tới người chưa nộp.
            </Text>
          </View>
        ) : null}

        {/* Student Roster Card */}
        <View className="gap-1 rounded-[20px] bg-white p-4">
          <Text className="pb-2 text-[16px] font-bold text-[#0f172a]">
            {activeTab === 'missing'
              ? 'Chưa nộp · 8 sinh viên'
              : activeTab === 'late'
                ? 'Nộp muộn · 3 sinh viên'
                : 'Đã nộp đúng hạn · 29 sinh viên'}
          </Text>

          {rows.map((stu, idx) => {
            const reminded = remindedIds.includes(stu.id);
            return (
              <View
                key={stu.id}
                className={`flex-row items-center gap-3 py-3 ${
                  idx < rows.length - 1 ? 'border-b border-[#f1f5f9]' : ''
                }`}>
                <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dbeafe]">
                  <Text className="text-[13px] font-bold text-[#2563eb]">{stu.initials}</Text>
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[14px] font-bold text-[#0f172a]">{stu.studentName}</Text>
                  <Text className="text-[12px] text-[#475569]">
                    {stu.studentCode} · {stu.submittedAt}
                  </Text>
                </View>
                {activeTab === 'missing' ? (
                  <Pressable
                    onPress={() => handleRemindOne(stu.id, stu.studentName)}
                    hitSlop={8}>
                    <Text
                      className={`text-[13px] font-bold ${
                        reminded ? 'text-[#15803d]' : 'text-[#2563eb]'
                      }`}>
                      {reminded ? 'Đã nhắc ✓' : 'Nhắc ›'}
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADE_ESSAY,
                        params: { id: stu.id },
                      })
                    }
                    hitSlop={8}>
                    <Text
                      className={`text-[13px] font-bold ${
                        stu.status === 'late' ? 'text-[#a45309]' : 'text-[#2563eb]'
                      }`}>
                      {stu.status === 'graded' ? `${stu.score}đ ›` : 'Chấm ›'}
                    </Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Fixed Bottom CTA */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-3">
        {activeTab === 'missing' ? (
          <Pressable
            onPress={() => showPreset('remind')}
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">
              Nhắc tất cả 8 sinh viên chưa nộp
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADE_ESSAY,
                params: { id: rows[0]?.id ?? 'sub-ma' },
              })
            }
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Bắt đầu chấm bài</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
