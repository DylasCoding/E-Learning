import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, ChevronDown, Clock } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { ddmmyyyy, eventDate, longDay, parseDate, parseTime, sameDay } from '@/features/calendar/dates';
import { useAuthStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

const PERSONAL = { id: '', code: 'Cá nhân', label: 'Lịch cá nhân', color: '#64748b' };

/**
 * F092-N — Tạo sự kiện lịch khớp Figma 759:22897
 */
export default function CreateCalendarEventScreen() {
  const { day, date, editId } = useLocalSearchParams<{ day?: string; date?: string; editId?: string }>();
  const user = useAuthStore((s) => s.user);
  const calendarEvents = useMockDbStore((s) => s.calendarEvents);
  const classes = useMockDbStore((s) => s.classes);
  const addCalendarEvent = useMockDbStore((s) => s.addCalendarEvent);
  const updateCalendarEvent = useMockDbStore((s) => s.updateCalendarEvent);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);
  const isLecturer = user?.role === 'lecturer';

  const existing = editId ? calendarEvents.find((e) => e.id === editId) : undefined;
  // Start from the event being edited, the day picked on the calendar, or today.
  const initial = existing
    ? eventDate(existing)
    : (date && parseDate(date)) ||
      (day ? new Date(new Date().getFullYear(), new Date().getMonth(), Number(day)) : new Date());

  // Lecturers schedule for one of their classes; everyone can add a personal event.
  const options = [
    ...(isLecturer
      ? classes
          .filter((c) => c.status === 'active' && c.lecturerId === (user?.id ?? 'lec-1'))
          .map((c) => ({ id: c.id, code: c.code, label: `${c.code} – ${c.name}`, color: '#2563eb' }))
      : []),
    PERSONAL,
  ];
  const [classId, setClassId] = useState(existing?.classId ?? options[0].id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const selectedClass = options.find((o) => o.id === classId) ?? PERSONAL;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [startDate, setStartDate] = useState(ddmmyyyy(initial));
  const [startTime, setStartTime] = useState(existing?.startTime ?? '18:00');
  const [endDate, setEndDate] = useState(ddmmyyyy(initial));
  const [endTime, setEndTime] = useState(existing?.endTime ?? '19:30');
  const [location, setLocation] = useState(existing?.location ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');

  const handleSave = () => {
    if (!title.trim()) {
      showPreset('required', 'Vui lòng nhập tên sự kiện');
      return;
    }
    const start = parseDate(startDate);
    const end = parseDate(endDate);
    const from = parseTime(startTime);
    const to = parseTime(endTime);
    if (!start || !end) {
      showToast('Ngày không hợp lệ, nhập theo dạng DD/MM/YYYY', 'error');
      return;
    }
    if (!from || !to) {
      showToast('Giờ không hợp lệ, nhập theo dạng HH:mm', 'error');
      return;
    }
    if (!sameDay(start, end)) {
      showToast('Sự kiện cần bắt đầu và kết thúc trong cùng một ngày', 'error');
      return;
    }
    const minutes = to.hours * 60 + to.minutes - (from.hours * 60 + from.minutes);
    if (minutes <= 0) {
      showToast('Giờ kết thúc phải sau giờ bắt đầu', 'error');
      return;
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const payload = {
      classId: selectedClass.id,
      lecturerId: existing?.lecturerId ?? user?.id ?? 'lec-1',
      day: start.getDate(),
      month: start.getMonth() + 1,
      year: start.getFullYear(),
      dayLabel: longDay(start),
      classCode: selectedClass.code,
      classLabel: selectedClass.label,
      title: title.trim(),
      startTime: `${pad(from.hours)}:${pad(from.minutes)}`,
      endTime: `${pad(to.hours)}:${pad(to.minutes)}`,
      durationLabel: `${minutes} phút`,
      location: location.trim(),
      description: description.trim(),
      dotColor: selectedClass.color,
    };

    if (existing) {
      updateCalendarEvent(existing.id, payload);
      showToast('Đã cập nhật sự kiện lịch', 'success');
    } else {
      addCalendarEvent(payload);
      showToast(
        selectedClass.id ? 'Đã thêm sự kiện mới vào lịch lớp' : 'Đã thêm vào lịch cá nhân',
        'success'
      );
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
          {isLecturer ? 'Thêm lịch cho lớp' : 'Thêm lịch cá nhân'}
        </Text>

        {/* Lớp học * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Lớp học *</Text>
          <Pressable
            onPress={() => setPickerOpen((v) => !v)}
            disabled={options.length < 2}
            className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <Text className="flex-1 text-[14px] text-[#475569]" numberOfLines={1}>
              {selectedClass.label}
            </Text>
            {options.length > 1 ? <ChevronDown size={18} color={NetHocColors.primary} /> : null}
          </Pressable>
          {pickerOpen ? (
            <View className="overflow-hidden rounded-[12px] border border-[#e2e8f0] bg-white">
              {options.map((o) => (
                <Pressable
                  key={o.id || 'personal'}
                  onPress={() => {
                    setClassId(o.id);
                    setPickerOpen(false);
                  }}
                  className={`px-3.5 py-3 active:bg-slate-50 ${o.id === classId ? 'bg-[#dbeafe]' : ''}`}>
                  <Text className="text-[14px] text-[#0f172a]">{o.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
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
                onChangeText={(v) => {
                  // Keep the end date in step while it matches the start date.
                  if (endDate === startDate) setEndDate(v);
                  setStartDate(v);
                }}
                placeholder="DD/MM/YYYY"
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Clock size={16} color="#94a3b8" />
              <TextInput
                value={startTime}
                onChangeText={setStartTime}
                placeholder="HH:mm"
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
                placeholder="DD/MM/YYYY"
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
            <View className="h-[48px] flex-1 flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-white px-3">
              <Clock size={16} color="#94a3b8" />
              <TextInput
                value={endTime}
                onChangeText={setEndTime}
                placeholder="HH:mm"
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
              placeholder="Nội dung, ghi chú cho sinh viên…"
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
