import { useMutation } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import * as Picker from 'expo-image-picker';
import { uploadAttachment } from '@/services/storage/upload';
import { useResource, useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import type { Course } from '@/features/classes/services';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar, Check, Clock, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

const COVER_SAMPLE = require('../../../../assets/figma/lecturer-class-cover.png');
const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('../../../../assets/figma/icon-more-vertical.svg');

const DEMO_SUBJECTS = ['Toán cao cấp', 'Vật lý đại cương', 'UX/UI Design', 'Mobile Development', 'Database Systems', 'Software Engineering'];
const current = new Date();
const academicYear = current.getFullYear() - Number(current.getMonth() < 7);
const YEAR_OPTIONS = [0, -1, 1].map((n) => `${academicYear + n}–${academicYear + n + 1}`);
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
  const [cover, setCover] = useState<Picker.ImagePickerAsset>();
  const [createdId, setCreatedId] = useState('');
  const finish = (id: string) => {
    router.replace({ pathname: ROUTES.LECTURER_CLASS.CREATE_SUCCESS, params: { id } });
  };
  const upload = useMutation({
    mutationFn: async ({ id, requestId }: { id: string; requestId: string }) => {
      if (!cover || !user || useAuthStore.getState().user?.id !== user.id) throw Error('Session changed');
      const form = new FormData();
      form.append('file', cover.file ?? ({
        uri: cover.uri, name: cover.fileName ?? 'cover.jpg', type: cover.mimeType ?? 'image/jpeg',
      } as unknown as Blob));
      await uploadAttachment({ kind: 'cover', resourceId: id, requestId }, form, useAuthStore.getState);
      return id;
    },
    onSuccess: (id) => {
      if (user?.id === useAuthStore.getState().user?.id) finish(id);
    },
  });
  const pickCover = async () => {
    try {
      const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (result.canceled) return;
      const file = result.assets[0];
      if ((file.fileSize ?? 0) > 10 * 1024 * 1024 ||
          (file.mimeType && !['image/jpeg', 'image/png'].includes(file.mimeType))) {
        showToast('Chọn ảnh JPG hoặc PNG tối đa 10 MB.', 'error');
        return;
      }
      setCover(file);
    } catch {
      showToast('Không thể chọn ảnh bìa. Hãy thử lại.', 'error');
    }
  };
  const save = useWrite<Course>('/classes', (created) => {
    setCreatedId(created.id);
    if (cover) upload.mutate({ id: created.id, requestId: Crypto.randomUUID() });
    else finish(created.id);
  });

  const [name, setName] = useState(demo ? 'Thiết kế Hệ thống Giao diện UX02' : '');
  const [subject, setSubject] = useState(demo ? 'UX/UI Design' : '');
  const [customSubject, setCustomSubject] = useState('');
  const existing = useResource<Course[]>('/classes?take=100', !demo);
  const subjects = demo ? DEMO_SUBJECTS : [...new Set(existing.data?.map((c) => c.subject))];
  const [year, setYear] = useState(YEAR_OPTIONS[0]);
  const [room, setRoom] = useState(demo ? 'B204' : '');
  const [hasCover, setHasCover] = useState(false);
  const [allowSelfJoin, setAllowSelfJoin] = useState(false);
  const [schedules, setSchedules] = useState<ScheduleRow[]>(demo ? [
    { id: 'r1', day: 'Thứ Hai', time: '07:30–08:15' },
    { id: 'r2', day: 'Thứ Tư', time: '07:30–08:15' },
  ] : []);

  const [errors, setErrors] = useState<{ name?: string; subject?: string }>({});
  const [pickerSheet, setPickerSheet] = useState<'subject' | 'year' | null>(null);

  const chooseSubject = (value: string) => {
    setSubject(value.trim());
    setErrors((old) => ({ ...old, subject: undefined }));
    setPickerSheet(null);
    setCustomSubject('');
  };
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
    const id = Crypto.randomUUID();
    setSchedules((prev) => [
      ...prev,
      { id, day: DAY_OPTIONS.find((d) => !prev.some((r) => r.day === d)) ?? DAY_OPTIONS[0], time: SLOT_OPTIONS[0] },
    ]);
  };

  const handleSubmit = () => {
    const nextErrors: { name?: string; subject?: string } = {};
    if (!name.trim()) nextErrors.name = 'Vui lòng nhập tên lớp.';
    if (!subject.trim()) nextErrors.subject = 'Vui lòng chọn học phần.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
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
    <ScreenContainer className="flex-1 bg-white" bottomSafeArea>
      {/* Teacher Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] leading-[18px] font-semibold text-[#0f172a]">Tạo lớp học</Text>
        <Pressable
          accessibilityLabel="Chọn năm học"
          onPress={() => setPickerSheet('year')}
          className="w-[44px] h-[44px] items-center justify-center"
        >
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        pointerEvents={createdId || save.isPending ? "none" : "auto"}
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] font-bold text-[#0f172a] leading-[34px]">
          Một lớp học mới, một hành trình mới.
        </Text>
        <Text className="font-sans text-[14px] text-[#475569] leading-[20px]">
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
          <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Tên lớp *</Text>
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
              placeholder={errors.name ? '' : 'Ví dụ: Thiết kế Hệ thống Giao diện UX02'}
              placeholderTextColor={NetHocColors.textSecondary}
              className="text-[14px] text-[#0f172a]"
            />
          </View>
          {errors.name && <Text className="font-sans text-[12px] leading-[17px] text-[#b91c1c]">{errors.name}</Text>}
        </View>

        {/* Học phần * & Năm học * (2 columns) */}
        <View className="flex-row gap-4">
          <View className="flex-1 gap-1.5">
            <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Học phần *</Text>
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
              <Image source={require('@/assets/figma/class-chevron.svg')} style={{ width: 20, height: 20 }} />
            </Pressable>
            {errors.subject && (
              <Text className="font-sans text-[12px] leading-[17px] text-[#b91c1c]">{errors.subject}</Text>
            )}
          </View>

          <View className="flex-1 gap-1.5">
            <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Năm học *</Text>
            <Pressable
              onPress={() => setPickerSheet('year')}
              className="bg-white h-[48px] rounded-[12px] px-3 flex-row items-center justify-between border border-[#e2e8f0]"
            >
              <Text className="font-sans text-[14px] text-[#475569] flex-1" numberOfLines={1}>
                {year}
              </Text>
              <Image source={require('@/assets/figma/class-chevron.svg')} style={{ width: 20, height: 20 }} />
            </Pressable>
          </View>
        </View>

        {/* Phòng học */}
        <View className="gap-1.5">
          <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Phòng học</Text>
          <View className="bg-white h-[48px] rounded-[12px] px-3 justify-center border border-[#e2e8f0]">
            <TextInput
              value={room}
              onChangeText={setRoom}
              placeholder="A201"
              placeholderTextColor={NetHocColors.textSecondary}
              className="font-sans text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Ảnh bìa Upload Zone */}
        <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Ảnh bìa</Text>
        <Pressable
          accessibilityLabel="Chọn ảnh bìa"
          onPress={() => {
            if (!demo) return void pickCover();
            setHasCover((v) => !v);
            showToast(!hasCover ? 'Đã chọn ảnh bìa mẫu cho lớp.' : 'Đã bỏ ảnh bìa.', 'info');
          }}
          className="bg-[#dbeafe] rounded-[12px] p-4 items-center justify-center overflow-hidden min-h-[107px] gap-2"
        >
          {hasCover || cover ? (
            <Image
              source={cover ? { uri: cover.uri } : COVER_SAMPLE}
              style={{ width: '100%', height: 140, borderRadius: 10 }}
              contentFit="cover"
            />
          ) : (
            <>
              <Image source={require('@/assets/figma/class-upload.svg')} style={{ width: 20, height: 20 }} />
              <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a] text-center">
                Chạm để tải ảnh bìa
              </Text>
              <Text className="font-sans text-[12px] text-[#475569] text-center">
                JPG hoặc PNG · Tối đa 10 MB
              </Text>
            </>
          )}
        </Pressable>

        {cover && <Pressable onPress={() => setCover(undefined)}>
          <Text className="text-primary text-center">Bỏ ảnh bìa</Text>
        </Pressable>}

        {/* Lịch học cố định */}
        <Text className="text-[19px] font-bold text-[#0f172a] leading-[23px]">Lịch học cố định</Text>
        <View className="bg-white rounded-[20px] p-4 gap-3">
          {!!scheduleDaysHeading && <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">{scheduleDaysHeading}</Text>}

          {schedules.map((row) => (
            <View key={row.id} className="flex-row gap-2">
              <Pressable
                onPress={() => handleCycleScheduleDay(row.id)}
                className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2"
              >
                <Calendar size={16} color={NetHocColors.textSecondary} />
                <Text className="font-sans text-[14px] text-[#0f172a]">{row.day}</Text>
              </Pressable>
              <Pressable
                onPress={() => handleCycleScheduleTime(row.id)}
                className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2"
              >
                <Clock size={16} color={NetHocColors.textSecondary} />
                <Text className="font-sans text-[14px] text-[#0f172a]">{row.time}</Text>
              </Pressable>
              <Pressable accessibilityLabel="Xóa buổi học" className="justify-center" hitSlop={6}
                onPress={() => setSchedules((prev) => prev.filter((item) => item.id !== row.id))}>
                <X size={18} color={NetHocColors.textSecondary} />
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
          <Text className="font-sans text-[12px] text-[#475569]">
            {allowSelfJoin ? 'Sinh viên có mã lớp vào thẳng lớp' : 'Cần giảng viên duyệt'}
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Primary Action */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-[48px]">
        {save.error && <Text accessibilityRole="alert" className="mb-2 text-danger">{errorMessage(save.error)}</Text>}
        {upload.isError && (
          <View className="gap-2 mb-3">
            <Text accessibilityRole="alert" className="text-danger">Lớp đã tạo. Chưa tải được ảnh bìa.</Text>
            <Pressable onPress={() => finish(createdId)}>
              <Text className="text-primary">Tiếp tục không có ảnh bìa</Text>
            </Pressable>
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={save.isPending || (!!createdId && !upload.isError)}
          onPress={() => upload.isError ? upload.mutate(upload.variables) : handleSubmit()}
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">{upload.isError ? 'Thử tải lại ảnh bìa' : upload.isPending ? 'Đang tải ảnh bìa…' : save.isPending ? 'Đang tạo lớp…' : 'Tạo lớp'}</Text>
        </Pressable>
      </View>

      <BottomSheet
        visible={pickerSheet !== null}
        title={pickerSheet === 'subject' ? 'Chọn học phần' : 'Chọn năm học'}
        onClose={() => setPickerSheet(null)}
      >
        <View className="gap-2">
          {pickerSheet === 'subject' && !demo && (
            <View className="gap-2">
              <TextInput value={customSubject} onChangeText={setCustomSubject} maxLength={160}
                placeholder="Nhập tên học phần" accessibilityLabel="Nhập tên học phần"
                className="font-sans h-[48px] border border-[#e2e8f0] px-3 rounded-[12px] text-[14px] text-[#0f172a]" />
              <Pressable onPress={() => chooseSubject(customSubject)} disabled={!customSubject.trim()}
                accessibilityRole="button" className="h-[44px] rounded-[12px] bg-[#2563eb] items-center justify-center">
                <Text className="text-white text-[14px] font-semibold">Dùng học phần này</Text>
              </Pressable>
            </View>
          )}
          {(pickerSheet === 'subject' ? subjects : YEAR_OPTIONS).map((opt) => {
            const active = (pickerSheet === 'subject' ? subject : year) === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => {
                  if (pickerSheet === 'subject') return chooseSubject(opt);
                  setYear(opt);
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
    </ScreenContainer>
  );
}
