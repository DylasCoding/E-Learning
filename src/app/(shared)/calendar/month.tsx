import { CalendarView } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Play, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
const OCT_2026_DAYS: (number | null)[] = [
  null,
  null,
  null,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  21,
  22,
  23,
  24,
  25,
  26,
  27,
  28,
  29,
  30,
  31,
  null,
];
const DOT_DAYS = new Set([5, 8, 11, 14, 16, 21, 23, 28]);

/**
 * F092 — Lịch tháng (Có sự kiện GV / Ngày trống GV / Có sự kiện HS)
 */
export default function MonthCalendarScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <CalendarView />;
}
function DemoScreen() {
  const user = useAuthStore((s) => s.user);
  const classes = useMockDbStore((s) => s.classes);
  const calendarEvents = useMockDbStore((s) => s.calendarEvents);

  const isLecturer = user?.role === 'lecturer';
  const [selectedDay, setSelectedDay] = useState(14);

  const visibleEvents = useMemo(() => {
    const allowedClassIds = new Set(
      classes
        .filter((c) =>
          isLecturer
            ? c.lecturerId === (user?.id ?? 'lec-1')
            : c.enrollmentStatus === 'joined'
        )
        .map((c) => c.id)
    );
    return calendarEvents.filter((ev) => allowedClassIds.has(ev.classId));
  }, [calendarEvents, classes, isLecturer, user?.id]);

  const dayEvents = useMemo(
    () => visibleEvents.filter((ev) => ev.day === selectedDay),
    [visibleEvents, selectedDay]
  );

  const weekdayName = useMemo(() => {
    const idx = OCT_2026_DAYS.indexOf(selectedDay);
    const col = idx >= 0 ? idx % 7 : 2;
    const names = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
    return names[col];
  }, [selectedDay]);

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Back Row */}
      <View className="h-[44px] flex-row items-center justify-between px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[40px] w-[40px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        {isLecturer ? (
          <Pressable
            onPress={() => router.push(ROUTES.SHARED.CALENDAR_CREATE)}
            className="flex-row items-center gap-1 rounded-full bg-[#dbeafe] px-3 py-1.5">
            <Plus size={14} color={NetHocColors.primary} />
            <Text className="text-[12px] font-bold text-[#2563eb]">Tạo sự kiện</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 36, gap: 18 }}
        showsVerticalScrollIndicator={false}>
        {/* Catalog Header */}
        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] font-bold tracking-wide text-[#2563eb]">NÉT HỌC</Text>
            <View className="rounded-full bg-[#7dd3fc] px-3 py-0.5">
              <Text className="text-[12px] font-bold text-[#0f172a]">
                {isLecturer ? 'Giảng viên' : 'Sinh viên'}
              </Text>
            </View>
          </View>
          <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.8px] text-[#0f172a]">
            Lịch
          </Text>
          <Text className="text-[14px] text-[#475569]">
            {isLecturer
              ? 'Lịch dạy, bài tập và kiểm tra của bạn.'
              : 'Lịch học, hạn nộp và kiểm tra của bạn.'}
          </Text>
        </View>

        {/* Segmented Control: Tháng | Tuần */}
        <View className="flex-row rounded-[14px] border border-[#e2e8f0] bg-white p-1">
          <View className="h-[42px] flex-1 items-center justify-center rounded-[10px] bg-[#2563eb]">
            <Text className="text-[14px] font-bold text-white">Tháng</Text>
          </View>
          <Pressable
            onPress={() => router.replace(ROUTES.SHARED.CALENDAR_WEEK)}
            className="h-[42px] flex-1 items-center justify-center rounded-[10px]">
            <Text className="text-[14px] font-bold text-[#0f172a]">Tuần</Text>
          </Pressable>
        </View>

        {/* Month Grid Card matching Figma F092 */}
        <View className="gap-3 rounded-[20px] bg-white p-4">
          <View className="flex-row items-center justify-between px-1">
            <ChevronLeft size={18} color="#475569" />
            <Text className="text-[16px] font-bold text-[#0f172a]">Tháng 10, 2026</Text>
            <ChevronRight size={18} color="#475569" />
          </View>

          <View className="flex-row">
            {WEEKDAYS.map((w) => (
              <View key={w} className="flex-1 items-center py-1">
                <Text className="text-[12px] font-semibold text-[#64748b]">{w}</Text>
              </View>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {OCT_2026_DAYS.map((day, idx) => {
              if (day === null) {
                return <View key={`empty-${idx}`} className="h-[44px] w-[14.28%]" />;
              }
              const active = day === selectedDay;
              const hasEvent =
                DOT_DAYS.has(day) || visibleEvents.some((ev) => ev.day === day);
              return (
                <Pressable
                  key={`day-${day}`}
                  onPress={() => setSelectedDay(day)}
                  className="h-[44px] w-[14.28%] items-center justify-center">
                  <View
                    className={`h-[38px] w-[38px] items-center justify-center rounded-full ${
                      active ? 'bg-[#2563eb]' : 'bg-transparent'
                    }`}>
                    <Text
                      className={`text-[14px] ${
                        active ? 'font-bold text-white' : 'font-medium text-[#0f172a]'
                      }`}>
                      {day}
                    </Text>
                    {hasEvent ? (
                      <View className="mt-0.5 flex-row gap-0.5">
                        <View
                          className={`h-[4px] w-[4px] rounded-full ${
                            active ? 'bg-white' : 'bg-[#2563eb]'
                          }`}
                        />
                        {day === 14 ? (
                          <View
                            className={`h-[4px] w-[4px] rounded-full ${
                              active ? 'bg-[#93c5fd]' : 'bg-[#38bdf8]'
                            }`}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Class Color Legend */}
          <View className="flex-row flex-wrap items-center gap-4 border-t border-[#f1f5f9] pt-2.5">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-[#2563eb]" />
              <Text className="text-[11px] text-[#475569]">UX01 · Thiết kế giao diện UX01</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-[#38bdf8]" />
              <Text className="text-[11px] text-[#475569]">RN02 · Lập trình Di động React Native</Text>
            </View>
          </View>
        </View>

        {/* Selected Day Events */}
        <Text className="text-[19px] font-bold text-[#0f172a]">
          {weekdayName}, {String(selectedDay).padStart(2, '0')}/10/2026
        </Text>

        {dayEvents.length === 0 ? (
          /* F092 Empty Day State */
          <View className="items-center gap-2.5 rounded-[20px] bg-white p-6">
            <View className="h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-[#dbeafe]">
              <CalendarIcon size={22} color={NetHocColors.primary} />
            </View>
            <Text className="text-center text-[17px] font-bold text-[#0f172a]">
              Không có sự kiện trong ngày này
            </Text>
            <Text className="text-center text-[13px] leading-[19px] text-[#475569]">
              {isLecturer
                ? 'Bạn có thể tạo lịch học bù, kiểm tra hoặc nhắc hạn nộp cho lớp.'
                : 'Hôm nay bạn không có tiết học hay hạn nộp nào. Hãy ôn bài sớm nhé!'}
            </Text>
            {isLecturer ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: ROUTES.SHARED.CALENDAR_CREATE,
                    params: { day: String(selectedDay) },
                  })
                }
                className="mt-1 h-[42px] items-center justify-center rounded-full bg-[#2563eb] px-5">
                <Text className="text-[13px] font-semibold text-white">+ Thêm sự kiện</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View className="gap-3">
            {dayEvents.map((ev) => (
              <Pressable
                key={ev.id}
                onPress={() =>
                  router.push({ pathname: ROUTES.SHARED.CALENDAR_EVENT, params: { id: ev.id } })
                }
                className="flex-row items-center gap-3.5 rounded-[20px] bg-white p-4 active:opacity-90">
                <Text className="w-[34px] text-[22px] font-medium text-[#475569]">
                  {ev.startTime.slice(0, 2)}
                </Text>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[15px] font-bold text-[#0f172a]" numberOfLines={1}>
                    {ev.title}
                  </Text>
                  <Text className="text-[12px] text-[#475569]">
                    {ev.startTime}–{ev.endTime} · {ev.location}
                  </Text>
                </View>
                <View className="h-[42px] w-[42px] items-center justify-center rounded-full bg-[#2563eb]">
                  <Play size={16} color="#ffffff" fill="#ffffff" />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
