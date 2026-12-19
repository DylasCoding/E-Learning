import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Play, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  dayKey,
  ddmmyyyy,
  eventDate,
  groupByDay,
  longDay,
  monthGrid,
  monthTitle,
  sameDay,
  startOfDay,
  WEEKDAY_SHORT,
} from '@/features/calendar/dates';
import { useVisibleEvents } from '@/features/calendar/useVisibleEvents';
import { useAuthStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

/**
 * F092 — Lịch tháng (Có sự kiện GV / Ngày trống GV / Có sự kiện HS). Real calendar months,
 * a dot per event under each day, and the selected day's events below.
 */
export default function MonthCalendarScreen() {
  const user = useAuthStore((s) => s.user);
  const isLecturer = user?.role === 'lecturer';
  const events = useVisibleEvents();

  const today = startOfDay(new Date());
  const [selected, setSelected] = useState(today);
  const [shown, setShown] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const byDay = useMemo(() => groupByDay(events), [events]);
  const cells = useMemo(() => monthGrid(shown.year, shown.month), [shown]);
  const dayEvents = byDay.get(dayKey(selected)) ?? [];

  // Legend: the classes that have events in the month on screen.
  const legend = useMemo(() => {
    const seen = new Map<string, { color: string; label: string }>();
    for (const ev of events) {
      const d = eventDate(ev);
      if (d.getFullYear() !== shown.year || d.getMonth() !== shown.month) continue;
      const key = ev.classId || 'personal';
      if (!seen.has(key))
        seen.set(key, {
          color: ev.dotColor,
          label: !ev.classId
            ? 'Lịch cá nhân'
            : ev.classLabel.startsWith(ev.classCode)
              ? ev.classLabel
              : `${ev.classCode} · ${ev.classLabel}`,
        });
    }
    return [...seen.values()];
  }, [events, shown]);

  const moveMonth = (delta: number) => {
    const next = new Date(shown.year, shown.month + delta, 1);
    setShown({ year: next.getFullYear(), month: next.getMonth() });
    // Keep the selection inside the month on screen.
    setSelected(
      next.getFullYear() === today.getFullYear() && next.getMonth() === today.getMonth() ? today : next
    );
  };

  const goToday = () => {
    setShown({ year: today.getFullYear(), month: today.getMonth() });
    setSelected(today);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Back Row */}
      <View className="h-[44px] flex-row items-center justify-between px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[40px] w-[40px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.SHARED.CALENDAR_CREATE,
              params: { date: ddmmyyyy(selected) },
            })
          }
          className="flex-row items-center gap-1 rounded-full bg-[#dbeafe] px-3 py-1.5">
          <Plus size={14} color={NetHocColors.primary} />
          <Text className="text-[12px] font-bold text-[#2563eb]">
            {isLecturer ? 'Tạo sự kiện' : 'Thêm lịch cá nhân'}
          </Text>
        </Pressable>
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
            onPress={() =>
              router.replace({
                pathname: ROUTES.SHARED.CALENDAR_WEEK,
                params: { date: ddmmyyyy(selected) },
              })
            }
            className="h-[42px] flex-1 items-center justify-center rounded-[10px]">
            <Text className="text-[14px] font-bold text-[#0f172a]">Tuần</Text>
          </Pressable>
        </View>

        {/* Month Grid Card matching Figma F092 */}
        <View className="gap-3 rounded-[20px] bg-white p-4">
          <View className="flex-row items-center justify-between px-1">
            <Pressable
              onPress={() => moveMonth(-1)}
              hitSlop={10}
              accessibilityLabel="Tháng trước"
              className="h-8 w-8 items-center justify-center rounded-full active:bg-slate-100">
              <ChevronLeft size={18} color="#475569" />
            </Pressable>
            <Pressable onPress={goToday} hitSlop={6}>
              <Text className="text-[16px] font-bold text-[#0f172a]">
                {monthTitle(shown.year, shown.month)}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => moveMonth(1)}
              hitSlop={10}
              accessibilityLabel="Tháng sau"
              className="h-8 w-8 items-center justify-center rounded-full active:bg-slate-100">
              <ChevronRight size={18} color="#475569" />
            </Pressable>
          </View>

          <View className="flex-row">
            {WEEKDAY_SHORT.map((w) => (
              <View key={w} className="flex-1 items-center py-1">
                <Text className="text-[12px] font-semibold text-[#64748b]">{w}</Text>
              </View>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {cells.map((day, idx) => {
              if (!day) {
                return <View key={`empty-${idx}`} className="h-[46px] w-[14.28%]" />;
              }
              const active = sameDay(day, selected);
              const isToday = sameDay(day, today);
              const dayList = byDay.get(dayKey(day)) ?? [];
              // One dot per event (max 3), in each event's class colour.
              const dots = dayList.slice(0, 3);
              return (
                <Pressable
                  key={dayKey(day)}
                  onPress={() => setSelected(day)}
                  className="h-[46px] w-[14.28%] items-center justify-center">
                  <View
                    className={`h-[40px] w-[40px] items-center justify-center rounded-full ${
                      active ? 'bg-[#2563eb]' : isToday ? 'border border-[#2563eb]' : 'bg-transparent'
                    }`}>
                    <Text
                      className={`text-[14px] ${
                        active
                          ? 'font-bold text-white'
                          : isToday
                            ? 'font-bold text-[#2563eb]'
                            : 'font-medium text-[#0f172a]'
                      }`}>
                      {day.getDate()}
                    </Text>
                    <View className="mt-0.5 h-[4px] flex-row gap-0.5">
                      {dots.map((ev) => (
                        <View
                          key={ev.id}
                          className="h-[4px] w-[4px] rounded-full"
                          style={{ backgroundColor: active ? '#ffffff' : ev.dotColor }}
                        />
                      ))}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Class Color Legend */}
          {legend.length > 0 ? (
            <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#f1f5f9] pt-2.5">
              {legend.map((item) => (
                <View key={item.label} className="flex-row items-center gap-1.5">
                  <View className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <Text className="text-[11px] text-[#475569]">{item.label}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Selected Day Events */}
        <View className="flex-row items-center justify-between">
          <Text className="flex-1 text-[19px] font-bold text-[#0f172a]">
            {sameDay(selected, today) ? `Hôm nay · ${ddmmyyyy(selected)}` : longDay(selected)}
          </Text>
          {dayEvents.length > 0 ? (
            <Text className="text-[13px] font-semibold text-[#475569]">
              {dayEvents.length} sự kiện
            </Text>
          ) : null}
        </View>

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
                : 'Ngày này bạn không có tiết học hay hạn nộp nào. Hãy ôn bài sớm nhé!'}
            </Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: ROUTES.SHARED.CALENDAR_CREATE,
                  params: { date: ddmmyyyy(selected) },
                })
              }
              className="mt-1 h-[42px] items-center justify-center rounded-full bg-[#2563eb] px-5">
              <Text className="text-[13px] font-semibold text-white">+ Thêm sự kiện</Text>
            </Pressable>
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
                <View className="w-[46px] items-center">
                  <Text className="text-[16px] font-bold text-[#0f172a]">{ev.startTime}</Text>
                  <Text className="text-[11px] text-[#64748b]">{ev.endTime}</Text>
                </View>
                <View className="h-[38px] w-[3px] rounded-full" style={{ backgroundColor: ev.dotColor }} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-[15px] font-bold text-[#0f172a]" numberOfLines={1}>
                    {ev.title}
                  </Text>
                  <Text className="text-[12px] text-[#475569]" numberOfLines={1}>
                    {[ev.classCode, ev.durationLabel, ev.location].filter(Boolean).join(' · ')}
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
