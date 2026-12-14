import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarClock, FolderOpen, Paperclip, Pin } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F062 — Đăng thông báo lớp học (hỗ trợ ghim & hẹn giờ đăng)
 */
export default function PostAnnouncementScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const createAnnouncement = useMockDbStore((s) => s.createAnnouncement);
  const currentUser = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const cls = classes.find((c) => c.id === id) ?? classes[0];

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [pinTop, setPinTop] = useState(false);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('15/10/2026');
  const [scheduleTime, setScheduleTime] = useState('08:00');
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [contentError, setContentError] = useState<string | undefined>(undefined);

  const handleSubmit = () => {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    let hasErr = false;

    if (!trimmedTitle) {
      setTitleError('Vui lòng nhập tiêu đề thông báo');
      hasErr = true;
    } else {
      setTitleError(undefined);
    }

    if (!trimmedContent) {
      setContentError('Vui lòng nhập nội dung thông báo');
      hasErr = true;
    } else {
      setContentError(undefined);
    }

    if (hasErr) {
      showPreset('required');
      return;
    }

    createAnnouncement(
      cls.id,
      currentUser?.fullName ?? 'ThS. Trần Quốc Bảo',
      trimmedTitle,
      trimmedContent,
      scheduleEnabled ? `${scheduleDate} · ${scheduleTime}` : undefined
    );

    showToast(
      scheduleEnabled
        ? `Đã hẹn giờ đăng thông báo lúc ${scheduleTime} ngày ${scheduleDate}`
        : 'Đã đăng thông báo tới cả lớp',
      'success'
    );
    router.back();
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Header */}
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <View>
          <Text className="text-[16px] font-bold text-ink-primary">Đăng thông báo</Text>
          <Text className="text-[12px] text-ink-secondary">{cls.name}</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Main content card */}
        <View className="gap-4 rounded-[20px] bg-surface p-4">
          <TextField
            label="Tiêu đề thông báo"
            required
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (titleError) setTitleError(undefined);
            }}
            placeholder="VD: Lịch báo cáo đồ án giữa kỳ tuần 8"
            errorText={titleError}
          />

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-ink-primary">
              Nội dung thông báo <Text className="text-[#b91c1c]">*</Text>
            </Text>
            <TextInput
              value={content}
              onChangeText={(text) => {
                setContent(text);
                if (contentError) setContentError(undefined);
              }}
              multiline
              textAlignVertical="top"
              placeholder="Nhập hướng dẫn, đường dẫn hoặc lưu ý gửi đến sinh viên…"
              placeholderTextColor="#94a3b8"
              className="min-h-[132px] rounded-[14px] border border-border bg-background p-3.5 text-[14px] leading-[21px] text-ink-primary"
            />
            {contentError ? (
              <Text className="text-[12px] text-[#b91c1c]">{contentError}</Text>
            ) : null}
          </View>

          {/* Attachment row */}
          <View className="gap-2">
            <Text className="text-[13px] font-semibold text-ink-primary">Đính kèm tài liệu</Text>
            <View className="flex-row flex-wrap gap-2">
              <Pressable
                onPress={() => {
                  setAttachedFile('Huong_dan_do_an_UX01.pdf');
                  showToast('Đã đính kèm tệp từ thiết bị', 'success');
                }}
                className="flex-row items-center gap-1.5 rounded-[12px] bg-primary-soft px-3 py-2">
                <Paperclip size={14} color={NetHocColors.primary} />
                <Text className="text-[12px] font-semibold text-primary">Tải tệp lên</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push(ROUTES.LECTURER_LESSONS.LIBRARY)}
                className="flex-row items-center gap-1.5 rounded-[12px] bg-background px-3 py-2">
                <FolderOpen size={14} color={NetHocColors.textSecondary} />
                <Text className="text-[12px] font-semibold text-ink-secondary">
                  Chọn từ thư viện
                </Text>
              </Pressable>
            </View>

            {attachedFile ? (
              <View className="flex-row items-center justify-between rounded-[12px] bg-primary-soft/60 px-3 py-2">
                <Text className="text-[12px] font-semibold text-primary">{attachedFile}</Text>
                <Pressable onPress={() => setAttachedFile(null)}>
                  <Text className="text-[12px] font-semibold text-[#b91c1c]">Gỡ</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>

        {/* Options card: Pin + Schedule */}
        <View className="gap-4 rounded-[20px] bg-surface p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <Pin size={18} color={NetHocColors.primary} />
              <View>
                <Text className="text-[14px] font-semibold text-ink-primary">
                  Ghim lên đầu bảng tin
                </Text>
                <Text className="text-[12px] text-ink-secondary">
                  Sinh viên sẽ luôn thấy bài đăng này trước tiên
                </Text>
              </View>
            </View>
            <Switch
              value={pinTop}
              onValueChange={setPinTop}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={pinTop ? NetHocColors.primary : '#ffffff'}
            />
          </View>

          <View className="h-[1px] bg-border" />

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <CalendarClock size={18} color={NetHocColors.primary} />
              <View>
                <Text className="text-[14px] font-semibold text-ink-primary">
                  Thiết lập hẹn giờ đăng
                </Text>
                <Text className="text-[12px] text-ink-secondary">
                  Tự động đăng vào ngày và giờ đã chọn
                </Text>
              </View>
            </View>
            <Switch
              value={scheduleEnabled}
              onValueChange={setScheduleEnabled}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={scheduleEnabled ? NetHocColors.primary : '#ffffff'}
            />
          </View>

          {scheduleEnabled ? (
            <View className="flex-row gap-3 pt-1">
              <View className="flex-1">
                <TextField
                  label="Ngày đăng"
                  value={scheduleDate}
                  onChangeText={setScheduleDate}
                  placeholder="DD/MM/YYYY"
                />
              </View>
              <View className="flex-1">
                <TextField
                  label="Giờ đăng"
                  value={scheduleTime}
                  onChangeText={setScheduleTime}
                  placeholder="HH:mm"
                />
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          label={scheduleEnabled ? 'Hẹn giờ đăng thông báo' : 'Đăng thông báo ngay'}
          onPress={handleSubmit}
        />
      </View>
    </ScreenContainer>
  );
}
