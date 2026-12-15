import { useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import type { Course } from '@/features/classes/services';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar, Check, ChevronDown, Clock, CloudUpload } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

const COVER_SAMPLE = require('../../../../assets/figma/lecturer-class-cover.png');
const BACK_ICON = require('../../../../assets/figma/icon-back.svg');
const MORE_ICON = require('../../../../assets/figma/icon-more-vertical.svg');

const SUBJECT_OPTIONS = ['UX/UI Design', 'Mobile Development', 'Database Systems', 'Software Engineering'];
const YEAR_OPTIONS = ['2026–2027', '2025–2026', 'HK2 · 2026–2027'];
const DAY_OPTIONS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const SLOT_OPTIONS = ['07:30–08:15', '09:20–10:05', '13:30–15:00', '18:00–19:30'];

interface ScheduleRow {
  id: string;
  day: string;
  time: string;
}

export default function LecturerCreateClassScreen() {
  const demo = APP_CONFIG.useMockApi;
  const user = useAuthStore((s) => s.user);
  const createClass = useMockDbStore((s) => s.createClass);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);
  const save = useWrite<Course>('/classes', (created) => {
    router.replace({ pathname: ROUTES.LECTURER_CLASS.CREATE_SUCCESS, params: { id: created.id } });
  });

  const [name, setName] = useState(demo ? 'Thiết kế Hệ thống Giao diện UX02' : '');
  const [subject, setSubject] = useState(demo ? 'UX/UI Design' : '');
  const [year, setYear] = useState('2026–2027');
  const [room, setRoom] = useState(demo ? 'B204' : '');
  const [hasCover, setHasCover] = useState(false);
  const [allowSelfJoin, setAllowSelfJoin] = useState(false);
  const [schedules, setSchedules] = useState<ScheduleRow[]>(demo ? [
    { id: 'r1', day: 'Thứ Hai', time: '07:30–08:15' },
    { id: 'r2', day: 'Thứ Tư', time: '07:30–08:15' },
  ] : []);

  const [errors, setErrors] = useState<{ name?: string; subject?: string }>({});
  const [pickerSheet, setPickerSheet] = useState<'subject' | 'year' | null>(null);

  const hasError = Boolean(errors.name || errors.subject);

  const handleCycleScheduleDay = (id: string) => {
    setSchedules((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextIdx = (DAY_OPTIONS.indexOf(row.day) + 1) % DAY_OPTIONS.length;
        return { ...row, day: DAY_OPTIONS[nextIdx] };
      })
    );
  };

  const handleCycleScheduleTime = (id: string) => {
    setSchedules((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextIdx = (SLOT_OPTIONS.indexOf(row.time) + 1) % SLOT_OPTIONS.length;
        return { ...row, time: SLOT_OPTIONS[nextIdx] };
      })
    );
  };

  const handleAddSession = () => {
    setSchedules((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, day: 'Thứ Sáu', time: '09:20–10:05' },
    ]);
  };

  const handleSubmit = () => {
    const nextErrors: { name?: string; subject?: string } = {};
    if (!name.trim()) nextErrors.name = 'Vui lòng nhập tên lớp.';
    if (!subject.trim()) nextErrors.subject = 'Vui lòng chọn học phần.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showPreset('required');
      return;
    }

    const scheduleSummary = schedules.map((s) => `${s.day} ${s.time}`).join(' · ');
    if (!demo) {
      save.mutate({
        name: name.trim(),
        subject: subject.trim(),
        semester: year,
        room: room.trim(),
        scheduleText: scheduleSummary,
        autoJoin: allowSelfJoin,
      });
      return;
    }
    const created = createClass({
      name: name.trim(),
      subject: subject.trim(),
      semester: `HK1 · ${year}`,
      room: room.trim() ? `Phòng ${room.trim()}` : 'Phòng B204',
      scheduleText: scheduleSummary,
      lecturerId: user?.role === 'lecturer' ? user.id : 'lec-1',
      lecturerName: user?.role === 'lecturer' ? user.fullName : 'ThS. Trần Quốc Bảo',
    });

    router.replace({
      pathname: ROUTES.LECTURER_CLASS.CREATE_SUCCESS,
      params: {
        id: created.id,
        name: created.name,
        code: created.code,
      },
    });
  };

  const scheduleDaysHeading = schedules.map((s) => s.day).join(' · ');

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Teacher Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Tạo lớp học</Text>
        <Pressable
          disabled={!demo}
          onPress={() => {
            setName('');
            setSubject('');
            setErrors({
              name: 'Vui lòng nhập tên lớp.',
              subject: 'Vui lòng chọn học phần.',
            });
            showPreset('required');
          }}
          className="w-[44px] h-[44px] items-center justify-center"
        >
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] font-bold text-[#0f172a] leading-[34px]">
          Một lớp học mới, một hành trình mới.
        </Text>
        <Text className="text-[14px] text-[#475569] leading-[20px]">
          Thiết lập thông tin để bắt đầu đồng hành cùng sinh viên.
        </Text>

        {/* F053 Validation Error Banner */}
        {hasError && (
          <View className="bg-[#fee2e2] min-h-[50px] rounded-[12px] px-[14px] py-3 flex-row items-center gap-2.5">
            <Text className="text-[18px] text-[#b91c1c] font-bold">!</Text>
            <Text className="flex-1 text-[14px] font-semibold text-[#b91c1c]">
              Kiểm tra các thông tin bắt buộc bên dưới.
            </Text>
          </View>
        )}

        {/* Tên lớp * */}
        <View className="gap-1.5">
          <Text className="text-[14px] font-semibold text-[#0f172a]">Tên lớp *</Text>
          <View
            className={`bg-white h-[48px] rounded-[12px] px-3 justify-center border ${
              errors.name ? 'border-[#b91c1c]' : 'border-[#e2e8f0]'
            }`}
          >
            <TextInput
              value={name}
              onChangeText={(t) => {
                setName(t);
                if (errors.name) setErrors((e) => ({ ...e, name: undefined }));
              }}
              accessibilityLabel="Tên lớp"
              maxLength={160}
              placeholder="Ví dụ: Thiết kế Hệ thống Giao diện UX02"
              placeholderTextColor={NetHocColors.textSecondary}
              className="text-[14px] text-[#0f172a]"
            />
          </View>
          {errors.name && <Text className="text-[12px] text-[#b91c1c]">{errors.name}</Text>}
        </View>

        {/* Học phần * & Năm học * (2 columns) */}
        <View className="flex-row gap-4">
          <View className="flex-1 gap-1.5">
            <Text className="text-[14px] font-semibold text-[#0f172a]">Học phần *</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chọn học phần"
              onPress={() => setPickerSheet('subject')}
              className={`bg-white h-[48px] rounded-[12px] px-3 flex-row items-center justify-between border ${
                errors.subject ? 'border-[#b91c1c]' : 'border-[#e2e8f0]'
              }`}
            >
              <Text
                className={`text-[14px] flex-1 ${subject ? 'text-[#0f172a]' : 'text-[#475569]'}`}
                numberOfLines={1}
              >
                {subject || 'Chọn học phần'}
              </Text>
              <ChevronDown size={18} color={NetHocColors.textSecondary} />
            </Pressable>
            {errors.subject && (
              <Text className="text-[12px] text-[#b91c1c]">{errors.subject}</Text>
            )}
          </View>

          <View className="flex-1 gap-1.5">
            <Text className="text-[14px] font-semibold text-[#0f172a]">Năm học *</Text>
            <Pressable
              onPress={() => setPickerSheet('year')}
              className="bg-white h-[48px] rounded-[12px] px-3 flex-row items-center justify-between border border-[#e2e8f0]"
            >
              <Text className="text-[14px] text-[#475569] flex-1" numberOfLines={1}>
                {year}
              </Text>
              <ChevronDown size={18} color={NetHocColors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Phòng học */}
        <View className="gap-1.5">
          <Text className="text-[14px] font-semibold text-[#0f172a]">Phòng học</Text>
          <View className="bg-white h-[48px] rounded-[12px] px-3 justify-center border border-[#e2e8f0]">
            <TextInput
              value={room}
              onChangeText={setRoom}
              placeholder="A201"
              placeholderTextColor={NetHocColors.textSecondary}
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Ảnh bìa Upload Zone */}
        <Text className="text-[14px] font-semibold text-[#0f172a]">Ảnh bìa</Text>
        <Pressable
          disabled={!demo}
          onPress={() => {
            setHasCover((v) => !v);
            showToast(!hasCover ? 'Đã chọn ảnh bìa mẫu cho lớp.' : 'Đã bỏ ảnh bìa.', 'info');
          }}
          className="bg-[#dbeafe] border border-dashed border-[#cbd5e1] rounded-[12px] p-4 items-center justify-center overflow-hidden min-h-[140px] gap-2"
        >
          {hasCover ? (
            <Image
              source={COVER_SAMPLE}
              style={{ width: '100%', height: 140, borderRadius: 10 }}
              contentFit="cover"
            />
          ) : (
            <>
              <CloudUpload size={24} color={NetHocColors.primary} />
              <Text className="text-[14px] font-semibold text-[#0f172a] text-center">
                Chạm để tải ảnh bìa
              </Text>
              <Text className="text-[12px] text-[#475569] text-center">
                {demo ? "JPG hoặc PNG · Tối đa 10 MB" : "Tạm thời dùng ảnh bìa mặc định"}
              </Text>
            </>
          )}
        </Pressable>

        {/* Lịch học cố định */}
        <Text className="text-[19px] font-bold text-[#0f172a] mt-1">Lịch học cố định</Text>
        <View className="bg-white rounded-[20px] p-4 gap-3">
          <Text className="text-[14px] font-semibold text-[#0f172a]">{scheduleDaysHeading}</Text>

          {schedules.map((row) => (
            <View key={row.id} className="flex-row gap-2">
              <Pressable
                onPress={() => handleCycleScheduleDay(row.id)}
                className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2"
              >
                <Calendar size={16} color={NetHocColors.textSecondary} />
                <Text className="text-[14px] text-[#0f172a]">{row.day}</Text>
              </Pressable>
              <Pressable
                onPress={() => handleCycleScheduleTime(row.id)}
                className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2"
              >
                <Clock size={16} color={NetHocColors.textSecondary} />
                <Text className="text-[14px] text-[#0f172a]">{row.time}</Text>
              </Pressable>
            </View>
          ))}

          <Pressable disabled={schedules.length >= 5} onPress={handleAddSession}>
            <Text className="text-[14px] font-semibold text-[#2563eb]">+ Thêm buổi học</Text>
          </Pressable>
        </View>

        {/* Switch Cho phép tự tham gia (Switch left, label right) */}
        <View className="bg-white rounded-[12px] px-3 py-2.5 gap-1">
          <View className="flex-row items-center gap-2.5">
            <Switch
              value={allowSelfJoin}
              onValueChange={setAllowSelfJoin}
              trackColor={{ false: '#cbd5e1', true: NetHocColors.primary }}
              thumbColor="#ffffff"
            />
            <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">
              Cho phép tự tham gia
            </Text>
          </View>
          <Text className="text-[12px] text-[#475569]">
            {allowSelfJoin ? 'Sinh viên có mã lớp vào thẳng lớp' : 'Cần giảng viên duyệt'}
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Primary Action */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-5">
        {save.error && <Text accessibilityRole="alert" className="mb-2 text-danger">{errorMessage(save.error)}</Text>}
        <Pressable
          accessibilityRole="button"
          disabled={save.isPending}
          onPress={handleSubmit}
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">{save.isPending ? 'Đang tạo lớp…' : 'Tạo lớp'}</Text>
        </Pressable>
      </View>

      <BottomSheet
        visible={pickerSheet !== null}
        title={pickerSheet === 'subject' ? 'Chọn học phần' : 'Chọn năm học'}
        onClose={() => setPickerSheet(null)}
      >
        <View className="gap-2">
          {(pickerSheet === 'subject' ? SUBJECT_OPTIONS : YEAR_OPTIONS).map((opt) => {
            const active = (pickerSheet === 'subject' ? subject : year) === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => {
                  if (pickerSheet === 'subject') {
                    setSubject(opt);
                    setErrors((e) => ({ ...e, subject: undefined }));
                  } else {
                    setYear(opt);
                  }
                  setPickerSheet(null);
                }}
                className={`p-3.5 rounded-[12px] border flex-row items-center justify-between ${
                  active ? 'bg-[#dbeafe] border-[#2563eb]' : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text className="text-[14px] font-medium text-[#0f172a]">{opt}</Text>
                {active && <Check size={18} color={NetHocColors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
