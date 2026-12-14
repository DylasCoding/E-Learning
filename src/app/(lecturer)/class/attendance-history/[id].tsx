import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { INITIAL_ATTENDANCE_HISTORY } from '@/features/lecturer/mockData';
import { useMockDbStore } from '@/mocks';

/**
 * F060 — Lịch sử điểm danh theo từng buổi học
 */
export default function AttendanceHistoryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const cls = classes.find((c) => c.id === id) ?? classes[0];

  const [expandedId, setExpandedId] = useState<string | null>(
    INITIAL_ATTENDANCE_HISTORY[0]?.id ?? null
  );

  const avgRate = Math.round(
    (INITIAL_ATTENDANCE_HISTORY.reduce(
      (acc, item) => acc + (item.present + item.late) / item.total,
      0
    ) /
      INITIAL_ATTENDANCE_HISTORY.length) *
      100
  );

  return (
    <ScreenContainer className="bg-background">
      {/* Header */}
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <View>
          <Text className="text-[16px] font-bold text-ink-primary">Lịch sử điểm danh</Text>
          <Text className="text-[12px] text-ink-secondary">{cls.name}</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 14 }}
        showsVerticalScrollIndicator={false}>
        {/* Overview Soft-Blue Banner */}
        <View className="flex-row items-center justify-between rounded-[20px] bg-primary-soft p-4">
          <View className="gap-1">
            <Text className="text-[12px] font-semibold text-primary">TỶ LỆ CHUYÊN CẦN LỚP</Text>
            <Text className="text-[24px] font-bold text-ink-primary">{avgRate}%</Text>
            <Text className="text-[12px] text-ink-secondary">
              {INITIAL_ATTENDANCE_HISTORY.length} buổi đã lưu điểm danh
            </Text>
          </View>
          <View className="h-12 w-12 items-center justify-center rounded-full bg-surface">
            <CalendarDays size={22} color={NetHocColors.primary} />
          </View>
        </View>

        {/* Session Cards */}
        {INITIAL_ATTENDANCE_HISTORY.map((session) => {
          const isOpen = expandedId === session.id;
          const rate = Math.round(((session.present + session.late) / session.total) * 100);
          const presentPct = (session.present / session.total) * 100;
          const latePct = (session.late / session.total) * 100;
          const excusedPct = (session.excused / session.total) * 100;
          const absentPct = (session.absent / session.total) * 100;

          return (
            <Pressable
              key={session.id}
              onPress={() => setExpandedId(isOpen ? null : session.id)}
              className="gap-3 rounded-[20px] bg-surface p-4">
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-[12px] font-semibold text-primary">
                    {session.dateLabel} · {session.slotLabel}
                  </Text>
                  <Text className="mt-0.5 text-[15px] font-bold text-ink-primary">
                    {session.topic}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Text className="text-[14px] font-bold text-[#15803d]">{rate}%</Text>
                  {isOpen ? (
                    <ChevronUp size={18} color={NetHocColors.textSecondary} />
                  ) : (
                    <ChevronDown size={18} color={NetHocColors.textSecondary} />
                  )}
                </View>
              </View>

              {/* Stacked Progress Bar */}
              <View className="h-2.5 flex-row overflow-hidden rounded-full bg-background">
                <View style={{ width: `${presentPct}%` }} className="bg-[#15803d]" />
                <View style={{ width: `${latePct}%` }} className="bg-[#d97706]" />
                <View style={{ width: `${excusedPct}%` }} className="bg-[#2563eb]" />
                <View style={{ width: `${absentPct}%` }} className="bg-[#dc2626]" />
              </View>

              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="text-[12px] font-medium text-[#15803d]">
                  Có mặt: {session.present}
                </Text>
                <Text className="text-[12px] font-medium text-[#b91c1c]">
                  Vắng: {session.absent}
                </Text>
                <Text className="text-[12px] font-medium text-[#a45309]">
                  Trễ: {session.late}
                </Text>
                <Text className="text-[12px] font-medium text-primary">
                  Có phép: {session.excused}
                </Text>
              </View>

              {isOpen ? (
                <View className="mt-1 gap-2.5 border-t border-border pt-3">
                  <Text className="text-[12px] text-ink-secondary">
                    Sĩ số buổi học: {session.total} sinh viên · Ghi nhận đầy đủ trạng thái chuyên cần.
                  </Text>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.LECTURER_CLASS.ATTENDANCE,
                        params: { id: cls.id },
                      })
                    }
                    className="self-start rounded-[10px] bg-primary-soft px-3.5 py-2">
                    <Text className="text-[12px] font-semibold text-primary">
                      Chỉnh sửa điểm danh buổi này
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </ScreenContainer>
  );
}
