import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Play } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  addDays,
  dayKey,
  ddmm,
  ddmmyyyy,
  groupByDay,
  longDay,
  parseDate,
  sameDay,
  startOfDay,
  startOfWeek,
  WEEKDAY_SHORT,
  weekRangeLabel,
} from '@/features/calendar/dates';
import { useVisibleEvents } from '@/features/calendar/useVisibleEvents';
import { useAuthStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

/**
 * F092-W — Lịch tuần (Có buổi học & Ngày trống). Shows the real week, its events per day,
 * and every event of the selected day below.
 */
export default function WeeklyTimetableScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const user = useAuthStore((s) => s.user);
  const isLecturer = user?.role === 'lecturer';
  const events = useVisibleEvents();

  const today = startOfDay(new Date());
  const [selected, setSelected] = useState(() => (date && parseDate(date)) || today);
  const weekStart = startOfWeek(selected);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const byDay = useMemo(() => groupByDay(events), [events]);
  const dayEvents = byDay.get(dayKey(selected)) ?? [];

  const weekCodes = new Map<string, string>();
  for (const d of days)
    for (const ev of byDay.get(dayKey(d)) ?? [])
      if (ev.classId && !weekCodes.has(ev.classCode)) weekCodes.set(ev.classCode, ev.classLabel);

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
            <View className="flex-row items-center gap-1">
              <Pressable
                onPress={() => setSelected(addDays(selected, -7))}
                hitSlop={8}
                accessibilityLabel="Tuần trước"
                className="h-8 w-8 items-center justify-center rounded-full active:bg-slate-200">
                <ChevronLeft size={18} color="#475569" />
              </Pressable>
              <Text className="text-[16px] font-bold text-[#0f172a]">{weekRangeLabel(weekStart)}</Text>
              <Pressable
                onPress={() => setSelected(addDays(selected, 7))}
                hitSlop={8}
                accessibilityLabel="Tuần sau"
                className="h-8 w-8 items-center justify-center rounded-full active:bg-slate-200">
                <ChevronRight size={18} color="#475569" />
              </Pressable>
            </View>
            <View className="flex-row items-center gap-3">
              <Pressable onPress={() => setSelected(today)} hitSlop={8}>
                <Text className="text-[13px] font-semibold text-[#2563eb]">Hôm nay</Text>
              </Pressable>
              <Pressable onPress={() => router.replace(ROUTES.SHARED.CALENDAR)} hitSlop={8}>
                <Text className="text-[13px] font-semibold text-[#2563eb]">Lịch tháng</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* 7-Column Weekly Strip matching Figma F092-W */}
        <View className="flex-row gap-1.5">
          {days.map((day, i) => {
            const active = sameDay(day, selected);
            const isToday = sameDay(day, today);
            const list = byDay.get(dayKey(day)) ?? [];
            const first = list[0];
            return (
              <Pressable
                key={dayKey(day)}
                onPress={() => setSelected(day)}
                className={`min-h-[190px] flex-1 items-center rounded-[14px] px-1 py-2.5 ${
                  active ? 'bg-[#dbeafe]' : 'bg-white'
                }`}>
                <Text className="text-[11px] font-medium text-[#64748b]">{WEEKDAY_SHORT[i]}</Text>
                <Text
                  className={`mt-1 text-[16px] font-bold ${
                    active || isToday ? 'text-[#2563eb]' : 'text-[#0f172a]'
                  }`}>
                  {day.getDate()}
                </Text>
                {isToday ? <View className="mt-0.5 h-[4px] w-[4px] rounded-full bg-[#2563eb]" /> : null}

                {first ? (
                  <View
                    className={`mt-3 w-full items-center gap-1 rounded-[10px] px-0.5 py-2 ${
                      active ? 'bg-[#bfdbfe]/60' : 'bg-[#dbeafe]'
                    }`}>
                    <Text
                      className="text-[10px] font-bold"
                      style={{ color: first.dotColor }}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}>
                      {first.classCode}
                    </Text>
                    <Text className="text-[10px] font-medium text-[#0f172a]">{first.startTime}</Text>
                    <Text className="text-[10px] font-medium text-[#0f172a]">{first.endTime}</Text>
                    {first.location ? (
                      <Text className="mt-1 text-[10px] text-[#475569]" numberOfLines={1}>
                        {first.location}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Text className="mt-4 text-[14px] text-[#94a3b8]">—</Text>
                )}
                {list.length > 1 ? (
                  <Text className="mt-1.5 text-[10px] font-semibold text-[#2563eb]">
                    +{list.length - 1}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* Legend */}
        {weekCodes.size > 0 ? (
          <Text className="px-1 text-[12px] leading-[18px] text-[#475569]">
            {[...weekCodes]
              .map(([code, label]) => (label.startsWith(code) ? label : `${code}: ${label}`))
              .join(' · ')}
          </Text>
        ) : null}

        {/* Selected Day Sessions or Empty State */}
        <View className="gap-3 px-1">
          <Text className="text-[19px] font-bold text-[#0f172a]">
            {sameDay(selected, today) ? `Hôm nay · ${ddmm(selected)}` : longDay(selected)}
          </Text>

          {dayEvents.length > 0 ? (
            dayEvents.map((ev) => (
              <Pressable
                key={ev.id}
                onPress={() =>
                  router.push({ pathname: ROUTES.SHARED.CALENDAR_EVENT, params: { id: ev.id } })
                }
                className="gap-3 rounded-[20px] bg-white p-4 active:opacity-90">
                <View className="self-start rounded-full bg-[#dbeafe] px-3 py-1">
                  <Text className="text-[12px] font-bold text-[#2563eb]">
                    {ev.startTime} – {ev.endTime}
                  </Text>
                </View>

                <View className="flex-row items-center gap-3">
                  <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-[#dbeafe]">
                    <Play size={18} color={NetHocColors.primary} />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="text-[16px] font-bold text-[#0f172a]">{ev.title}</Text>
                    <Text className="text-[13px] text-[#475569]">
                      {[ev.classLabel, ev.location].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={NetHocColors.primary} />
                </View>

                <Text className="text-[13px] font-bold text-[#2563eb]">Chi tiết →</Text>
              </Pressable>
            ))
          ) : (
            /* F092-W Empty Day State */
            <View className="items-center gap-2.5 rounded-[20px] bg-white p-6">
              <View className="h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-[#dbeafe]">
                <CalendarIcon size={22} color={NetHocColors.primary} />
              </View>
              <Text className="text-center text-[17px] font-bold text-[#0f172a]">
                {sameDay(selected, today) ? 'Không có buổi học hôm nay' : 'Không có buổi học ngày này'}
              </Text>
              <Text className="text-center text-[13px] leading-[19px] text-[#475569]">
                Dành thời gian ôn lại bài giảng đã học hoặc hoàn thành bài tập sắp đến hạn nhé!
              </Text>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: ROUTES.SHARED.CALENDAR_CREATE,
                    params: { date: ddmmyyyy(selected) },
                  })
                }
                className="mt-1 h-[44px] items-center justify-center rounded-full bg-[#2563eb] px-5">
                <Text className="text-[13px] font-semibold text-white">+ Thêm sự kiện</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
