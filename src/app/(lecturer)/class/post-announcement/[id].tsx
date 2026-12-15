import { PostForm } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, Clock, CloudUpload } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

export default function LecturerPostAnnouncementScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <PostForm />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const createAnnouncement = useMockDbStore((s) => s.createAnnouncement);
  const user = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const cls = useMemo(
    () => classes.find((c) => c.id === id) ?? classes[0],
    [classes, id]
  );

  const [content, setContent] = useState(
    'Các em ôn tập Chương 1–2 và hoàn thành bài thực hành trước tiết học tới nhé. Thầy sẽ giải đáp các thắc mắc trực tiếp trên lớp.'
  );
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [recipientMode, setRecipientMode] = useState<'all' | 'individual'>('all');
  const [pinned, setPinned] = useState(true);
  const [scheduled, setScheduled] = useState(false);
  const [disableComments, setDisableComments] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('15/10/2026');
  const [scheduleTime, setScheduleTime] = useState('07:00');

  if (!cls) return null;

  const handleSubmit = () => {
    if (!content.trim()) {
      showPreset('required');
      return;
    }

    const firstSentence = content.trim().split(/[.!?\n]/)[0].slice(0, 48) || 'Thông báo lớp học';
    const scheduledLabel = scheduled ? `${scheduleTime}, ${scheduleDate.slice(0, 5)}` : undefined;

    createAnnouncement(
      cls.id,
      user?.fullName ?? 'ThS. Trần Quốc Bảo',
      firstSentence,
      content.trim(),
      scheduledLabel,
      pinned
    );

    showToast(
      scheduled
        ? `Đã hẹn giờ đăng lúc ${scheduleTime}, ${scheduleDate}.`
        : 'Đã đăng thông báo tới bảng tin lớp.',
      'success'
    );
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Đăng thông báo</Text>
        <View className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] font-bold text-[#0f172a]">Gửi điều cần nhắn</Text>
        <Text className="text-[14px] text-[#475569]">
          {cls.code} – {cls.name} · {user?.fullName ?? 'ThS. Trần Quốc Bảo'}
        </Text>

        {/* Nội dung * */}
        <View className="gap-2 mt-1">
          <Text className="text-[14px] font-semibold text-[#0f172a]">Nội dung *</Text>
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-[14px] min-h-[128px]">
            <TextInput
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              placeholder="Nhập nội dung thông báo gửi sinh viên..."
              placeholderTextColor="#94a3b8"
              className="text-[14px] text-[#0f172a] leading-[20px] min-h-[100px]"
            />
          </View>
        </View>

        {/* Upload Zone */}
        <Pressable
          onPress={() =>
            setAttachmentName((prev) => (prev ? null : 'Phieu_bai_tap_Ham_so.pdf'))
          }
          className="bg-[#dbeafe] border border-dashed border-[#cbd5e1] rounded-[12px] p-4 min-h-[107px] items-center justify-center gap-1.5"
        >
          <CloudUpload size={24} color={NetHocColors.primary} />
          <Text className="text-[14px] font-semibold text-[#0f172a] text-center">
            {attachmentName ?? 'Thêm ảnh hoặc tài liệu đính kèm'}
          </Text>
          <Text className="text-[12px] text-[#475569] text-center">
            {attachmentName
              ? 'Đã đính kèm · Chạm để gỡ bỏ'
              : 'JPG, PNG, PDF hoặc DOCX · Tối đa 10 MB'}
          </Text>
        </Pressable>

        {/* Người nhận */}
        <Text className="text-[14px] font-semibold text-[#0f172a]">Người nhận</Text>
        <View className="flex-row gap-2">
          <Pressable
            onPress={() => setRecipientMode('all')}
            className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
              recipientMode === 'all'
                ? 'bg-[#2563eb] border-[#2563eb]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <Text
              className={`text-[14px] font-medium ${
                recipientMode === 'all' ? 'text-white' : 'text-[#475569]'
              }`}
            >
              Cả lớp
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setRecipientMode('individual')}
            className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
              recipientMode === 'individual'
                ? 'bg-[#2563eb] border-[#2563eb]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <Text
              className={`text-[14px] font-medium ${
                recipientMode === 'individual' ? 'text-white' : 'text-[#475569]'
              }`}
            >
              Từng sinh viên
            </Text>
          </Pressable>
        </View>

        {/* Toggle 1: Ghim thông báo */}
        <View className="bg-white rounded-[12px] px-3 py-2.5 flex-row items-center gap-2.5">
          <Switch
            value={pinned}
            onValueChange={setPinned}
            trackColor={{ false: '#cbd5e1', true: NetHocColors.primary }}
            thumbColor="#ffffff"
          />
          <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">Ghim thông báo</Text>
        </View>

        {/* Toggle 2: Hẹn giờ đăng */}
        <View className="bg-white rounded-[12px] px-3 py-2.5 gap-1">
          <View className="flex-row items-center gap-2.5">
            <Switch
              value={scheduled}
              onValueChange={setScheduled}
              trackColor={{ false: '#cbd5e1', true: NetHocColors.primary }}
              thumbColor="#ffffff"
            />
            <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">Hẹn giờ đăng</Text>
          </View>
          <Text className="text-[12px] text-[#475569]">
            {scheduled
              ? `Đăng lúc ${scheduleTime}, ${scheduleDate.slice(0, 5)}`
              : 'Tắt để đăng ngay sau khi xác nhận.'}
          </Text>
        </View>

        {/* F062 Schedule Date/Time Pickers & Banner */}
        {scheduled && (
          <>
            <View className="flex-row gap-2">
              <View className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2">
                <Calendar size={16} color={NetHocColors.textSecondary} />
                <TextInput
                  value={scheduleDate}
                  onChangeText={setScheduleDate}
                  className="flex-1 text-[14px] text-[#0f172a]"
                />
              </View>
              <View className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2">
                <Clock size={16} color={NetHocColors.textSecondary} />
                <TextInput
                  value={scheduleTime}
                  onChangeText={setScheduleTime}
                  className="flex-1 text-[14px] text-[#0f172a]"
                />
              </View>
            </View>

            <View className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
              <Text className="text-[18px] text-[#0f172a]">↗</Text>
              <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
                Đăng lúc {scheduleTime}, {scheduleDate.slice(0, 5)}
              </Text>
            </View>
          </>
        )}

        {/* Toggle 3: Tắt bình luận */}
        <View className="bg-white rounded-[12px] px-3 py-2.5 flex-row items-center gap-2.5">
          <Switch
            value={disableComments}
            onValueChange={setDisableComments}
            trackColor={{ false: '#cbd5e1', true: NetHocColors.primary }}
            thumbColor="#ffffff"
          />
          <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">Tắt bình luận</Text>
        </View>

        <Text className="text-[12px] text-[#475569]">
          Thông báo sẽ được gửi đến{' '}
          {recipientMode === 'all' ? `${cls.studentCount} sinh viên trong lớp.` : 'sinh viên đã chọn.'}
        </Text>
      </ScrollView>

      {/* Fixed Primary Action Pill */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-5">
        <Pressable
          onPress={handleSubmit}
          className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">
            {scheduled ? 'Hẹn giờ' : 'Đăng'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
