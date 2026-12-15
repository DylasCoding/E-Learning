import { CalendarView } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar as CalendarIcon, ChevronRight, Play } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useAuthStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

interface WeekDayColumn {
  dow: string;
  day: number;
  session?: {
    shortName: string;
    timeTop: string;
    timeBottom: string;
    room: string;
    fullTitle: string;
    courseMeta: string;
    lecturerMeta: string;
  };
}

const WEEK_DATA: WeekDayColumn[] = [
  {
    dow: 'T2',
    day: 12,
    session: {
      shortName: 'UX01',
      timeTop: '18:00',
      timeBottom: '19:30',
      room: 'B204',
      fullTitle: 'Auto Layout & Component',
      courseMeta: 'Thiết kế giao diện UX01 · Phòng B204',
      lecturerMeta: 'ThS. Trần Quốc Bảo · Phòng B204',
    },
  },
  { dow: 'T3', day: 13 },
  {
    dow: 'T4',
    day: 14,
    session: {
      shortName: 'UX01',
      timeTop: '18:00',
      timeBottom: '19:30',
      room: 'Meet',
      fullTitle: 'Tư duy thiết kế & Component Variants',
      courseMeta: 'Thiết kế giao diện UX01 · Google Meet',
      lecturerMeta: 'ThS. Trần Quốc Bảo · meet.nethoc.edu.vn/ux01',
    },
  },
  {
    dow: 'T5',
    day: 15,
    session: {
      shortName: 'RN02',
      timeTop: '09:20',
      timeBottom: '10:50',
      room: 'A305',
      fullTitle: 'Điều hướng Expo Router & State',
      courseMeta: 'Lập trình Di động React Native · Lab A305',
      lecturerMeta: 'ThS. Trần Quốc Bảo · Phòng Lab A305',
    },
  },
  {
    dow: 'T6',
    day: 16,
    session: {
      shortName: 'RN02',
      timeTop: '08:00',
      timeBottom: '09:45',
      room: 'A305',
      fullTitle: 'Thực hành API & Offline Cache',
      courseMeta: 'Lập trình Di động React Native · Lab A305',
      lecturerMeta: 'ThS. Trần Quốc Bảo · Phòng Lab A305',
    },
  },
  { dow: 'T7', day: 17 },
  { dow: 'CN', day: 18 },
];

/**
 * F092-W — Lịch tuần — Có buổi học & Ngày trống (matching Figma 759:22964 & 759:23043)
 */
export default function WeeklyTimetableScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <CalendarView week />;
}
function DemoScreen() {
  const user = useAuthStore((s) => s.user);
  const isLecturer = user?.role === 'lecturer';
  const [selectedDay, setSelectedDay] = useState(14);

  const selectedCol = WEEK_DATA.find((d) => d.day === selectedDay) ?? WEEK_DATA[2];

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Thời khóa biểu</Text>
        <Pressable
          onPress={() => router.replace(ROUTES.SHARED.CALENDAR)}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 40, gap: 18 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-2 px-1">
          <Text className="text-[28px] font-bold tracking-[-0.6px] text-[#0f172a]">
            {isLecturer ? 'Tuần này dạy gì?' : 'Tuần này học gì?'}
          </Text>
          <View className="flex-row items-center justify-between">
            <Text className="text-[17px] font-bold text-[#0f172a]">12 – 18/10/2026</Text>
            <View className="flex-row items-center gap-3">
              <Pressable onPress={() => setSelectedDay(14)} hitSlop={8}>
                <Text className="text-[13px] font-semibold text-[#2563eb]">‹ Hôm nay ›</Text>
              </Pressable>
              <Pressable onPress={() => router.replace(ROUTES.SHARED.CALENDAR)} hitSlop={8}>
                <Text className="text-[13px] font-semibold text-[#2563eb]">Lịch tháng</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* 7-Column Weekly Strip matching exact Figma F092-W */}
        <View className="flex-row gap-1.5">
          {WEEK_DATA.map((col) => {
            const active = col.day === selectedDay;
            return (
              <Pressable
                key={col.day}
                onPress={() => setSelectedDay(col.day)}
                className={`min-h-[210px] flex-1 items-center rounded-[14px] px-1 py-2.5 ${
                  active ? 'bg-[#dbeafe]' : 'bg-white'
                }`}>
                <Text className="text-[11px] font-medium text-[#64748b]">{col.dow}</Text>
                <Text
                  className={`mt-1 text-[16px] font-bold ${
                    active ? 'text-[#2563eb]' : 'text-[#0f172a]'
                  }`}>
                  {col.day}
                </Text>

                {col.session ? (
                  <View
                    className={`mt-3 w-full items-center gap-1 rounded-[10px] px-0.5 py-2 ${
                      active ? 'bg-[#bfdbfe]/60' : 'bg-[#dbeafe]'
                    }`}>
                    <Text
                      className="text-[11px] font-bold text-[#2563eb]"
                      numberOfLines={1}>
                      {col.session.shortName}
                    </Text>
                    <Text className="text-[10px] font-medium text-[#0f172a]">
                      {col.session.timeTop}
                    </Text>
                    <Text className="text-[10px] font-medium text-[#0f172a]">
                      {col.session.timeBottom}
                    </Text>
                    <Text className="mt-1 text-[10px] text-[#475569]" numberOfLines={1}>
                      {col.session.room}
                    </Text>
                  </View>
                ) : (
                  <Text className="mt-4 text-[14px] text-[#94a3b8]">—</Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Legend */}
        <Text className="px-1 text-[12px] leading-[18px] text-[#475569]">
          UX01: Thiết kế giao diện UX01 · RN02: Lập trình Di động React Native
        </Text>

        {/* Selected Day Session Card or Empty State */}
        <View className="gap-3 px-1">
          <Text className="text-[19px] font-bold text-[#0f172a]">
            {selectedDay === 14 ? 'Hôm nay · 14/10' : `${selectedCol.dow} · ${selectedDay}/10`}
          </Text>

          {selectedCol.session ? (
            <Pressable
              onPress={() =>
                isLecturer
                  ? router.push({ pathname: ROUTES.SHARED.CALENDAR_EVENT, params: { id: 'ev-1' } })
                  : router.push({
                      pathname: ROUTES.STUDENT_CLASS.SESSION,
                      params: { id: 'cls-ux01' },
                    })
              }
              className="gap-3 rounded-[20px] bg-white p-4 active:opacity-90">
              <View className="self-start rounded-full bg-[#dbeafe] px-3 py-1">
                <Text className="text-[12px] font-bold text-[#2563eb]">
                  {selectedCol.session.timeTop} – {selectedCol.session.timeBottom}
                </Text>
              </View>

              <View className="flex-row items-center gap-3">
                <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-[#dbeafe]">
                  <Play size={18} color={NetHocColors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[16px] font-bold text-[#0f172a]">
                    {selectedCol.session.fullTitle}
                  </Text>
                  <Text className="text-[13px] text-[#475569]">
                    {selectedCol.session.courseMeta}
                  </Text>
                </View>
                <ChevronRight size={18} color={NetHocColors.primary} />
              </View>

              <Text className="text-[13px] text-[#475569]">
                {selectedCol.session.lecturerMeta}
              </Text>

              <Text className="text-[13px] font-bold text-[#2563eb]">Chi tiết buổi học →</Text>
            </Pressable>
          ) : (
            /* F092-W Empty Day State matching Figma 759:23043 */
            <View className="items-center gap-2.5 rounded-[20px] bg-white p-6">
              <View className="h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-[#dbeafe]">
                <CalendarIcon size={22} color={NetHocColors.primary} />
              </View>
              <Text className="text-center text-[17px] font-bold text-[#0f172a]">
                Không có buổi học hôm nay
              </Text>
              <Text className="text-center text-[13px] leading-[19px] text-[#475569]">
                Dành thời gian ôn lại bài giảng đã học hoặc hoàn thành bài tập sắp đến hạn nhé!
              </Text>
              {!isLecturer ? (
                <Pressable
                  onPress={() => router.push(ROUTES.STUDENT_LESSONS.LIST)}
                  className="mt-1 h-[44px] items-center justify-center rounded-full bg-[#2563eb] px-5">
                  <Text className="text-[13px] font-semibold text-white">Xem bài giảng đã tải</Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
