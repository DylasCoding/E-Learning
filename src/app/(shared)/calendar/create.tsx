import { CalendarView } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, ChevronDown, Clock } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

/**
 * F092-N — Tạo sự kiện lịch khớp Figma 759:22897
 */
export default function CreateCalendarEventScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <CalendarView />;
}
function DemoScreen() {
  const { day, editId } = useLocalSearchParams<{ day?: string; editId?: string }>();
  const user = useAuthStore((s) => s.user);
  const calendarEvents = useMockDbStore((s) => s.calendarEvents);
  const addCalendarEvent = useMockDbStore((s) => s.addCalendarEvent);
  const updateCalendarEvent = useMockDbStore((s) => s.updateCalendarEvent);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const existing = editId ? calendarEvents.find((e) => e.id === editId) : undefined;
  const initDay = existing?.day ?? Number(day || '16');

  const [classLabel] = useState(existing?.classLabel ?? 'UX01 – Thiết kế giao diện UX01');
  const [title, setTitle] = useState(existing?.title ?? 'Kiểm tra giữa kỳ · UX01');
  const [startDate, setStartDate] = useState(`${String(initDay).padStart(2, '0')}/10/2026`);
  const [startTime, setStartTime] = useState(existing?.startTime ?? '18:00');
  const [endDate, setEndDate] = useState(`${String(initDay).padStart(2, '0')}/10/2026`);
  const [endTime, setEndTime] = useState(existing?.endTime ?? '19:30');
  const [location, setLocation] = useState(existing?.location ?? 'Phòng B204');
  const [description, setDescription] = useState(
    existing?.description ?? 'Nội dung Chương 1–2: Nguyên lý UX, hệ thống lưới 8pt & Design System.'
  );

  const handleSave = () => {
    if (!title.trim()) {
      showPreset('required', 'Vui lòng nhập tên sự kiện');
      return;
    }

    const parsedDay = Math.min(31, Math.max(1, Number(startDate.split('/')[0]) || 16));
    const payload = {
      classId: existing?.classId ?? 'cls-ux01',
      lecturerId: existing?.lecturerId ?? (user?.role === 'lecturer' ? user.id : 'lec-1'),
      day: parsedDay,
      month: 10,
      year: 2026,
      dayLabel: `Ngày ${String(parsedDay).padStart(2, '0')}/10/2026`,
      classCode: existing?.classCode ?? 'UX01',
      classLabel,
      title: title.trim(),
      startTime: startTime.trim() || '18:00',
      endTime: endTime.trim() || '19:30',
      durationLabel: '90 phút',
      location: location.trim() || 'Phòng B204',
      description: description.trim(),
      dotColor: '#2563eb',
    };

    if (existing) {
      updateCalendarEvent(existing.id, payload);
      showToast('Đã cập nhật sự kiện lịch', 'success');
    } else {
      addCalendarEvent(payload);
      showToast('Đã thêm sự kiện mới vào lịch lớp', 'success');
    }
    router.back();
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
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          {existing ? 'Sửa sự kiện lịch' : 'Tạo sự kiện lịch'}
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 110, gap: 14 }}
        showsVerticalScrollIndicator={false}>
        <Text className="text-[26px] font-bold tracking-[-0.5px] text-[#0f172a]">
          Thêm lịch cho lớp
        </Text>

        {/* Lớp học * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Lớp học *</Text>
          <View className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <Text className="text-[14px] text-[#475569]">{classLabel}</Text>
            <ChevronDown size={18} color={NetHocColors.primary} />
          </View>
        </View>

        {/* Tên sự kiện * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Tên sự kiện *</Text>
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ví dụ: Kiểm tra giữa kỳ"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Bắt đầu * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Bắt đầu *</Text>
          <View className="flex-row gap-2.5">
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Calendar size={16} color="#94a3b8" />
              <TextInput
                value={startDate}
                onChangeText={setStartDate}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Clock size={16} color="#94a3b8" />
              <TextInput
                value={startTime}
                onChangeText={setStartTime}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
          </View>
        </View>

        {/* Kết thúc * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Kết thúc *</Text>
          <View className="flex-row gap-2.5">
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Calendar size={16} color="#94a3b8" />
              <TextInput
                value={endDate}
                onChangeText={setEndDate}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Clock size={16} color="#94a3b8" />
              <TextInput
                value={endTime}
                onChangeText={setEndTime}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
          </View>
        </View>

        {/* Địa điểm hoặc liên kết */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Địa điểm hoặc liên kết</Text>
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Phòng học hoặc link Google Meet"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Nội dung */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Nội dung</Text>
          <View className="min-h-[104px] rounded-[12px] border border-[#e2e8f0] bg-white p-3.5">
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              className="min-h-[76px] text-[14px] leading-[20px] text-[#0f172a]"
            />
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Save CTA */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={handleSave}
          className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">Lưu sự kiện</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
