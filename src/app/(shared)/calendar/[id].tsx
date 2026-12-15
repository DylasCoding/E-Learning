import { CalendarView } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

/**
 * F092-D — Chi tiết sự kiện lịch khớp Figma 759:22926
 */
export default function CalendarEventDetailScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <CalendarView />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const user = useAuthStore((s) => s.user);
  const calendarEvents = useMockDbStore((s) => s.calendarEvents);

  const isLecturer = user?.role === 'lecturer';
  const event = useMemo(
    () => calendarEvents.find((e) => e.id === id) ?? calendarEvents[2] ?? calendarEvents[0],
    [calendarEvents, id]
  );

  if (!event) return null;

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Chi tiết sự kiện</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 150, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="self-start rounded-full bg-[#dbeafe] px-3.5 py-1.5">
          <Text className="text-[12px] font-bold text-[#2563eb]">
            {isLecturer ? 'Giảng viên' : 'Lịch lớp'}
          </Text>
        </View>

        <View className="gap-1">
          <Text className="text-[26px] font-bold tracking-[-0.5px] text-[#0f172a]">
            {event.title}
          </Text>
          <Text className="text-[14px] text-[#475569]">{event.classLabel}</Text>
        </View>

        {/* Time & Room Card */}
        <View className="gap-1.5 rounded-[20px] bg-white p-4">
          <Text className="text-[16px] font-bold text-[#0f172a]">{event.dayLabel}</Text>
          <Text className="text-[14px] text-[#475569]">
            {event.startTime}–{event.endTime} · {event.durationLabel}
          </Text>
          <Text className="pt-0.5 text-[14px] font-bold text-[#2563eb]">{event.location}</Text>
        </View>

        {/* Description Card */}
        <View className="gap-1.5 rounded-[20px] bg-white p-4">
          <Text className="text-[16px] font-bold text-[#0f172a]">Nội dung sự kiện</Text>
          <Text className="text-[14px] leading-[21px] text-[#475569]">{event.description}</Text>
        </View>

        {/* Visibility & Permission Card */}
        <View className="gap-2.5 rounded-[20px] bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[13px] text-[#475569]">Hiển thị trong</Text>
            <Text className="text-[13px] font-bold text-[#0f172a]">
              Lịch lớp {event.classCode}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[13px] text-[#475569]">Quyền của bạn</Text>
            <Text className="text-[13px] font-bold text-[#0f172a]">
              {isLecturer ? 'Giảng viên · Có thể sửa' : 'Sinh viên · Chỉ xem'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom CTAs */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
        {isLecturer ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.SHARED.CALENDAR_CREATE,
                params: { editId: event.id },
              })
            }
            className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Sửa sự kiện</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => router.back()}
          className="h-[52px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
          <Text className="text-[14px] font-semibold text-[#2563eb]">Quay lại lịch</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
