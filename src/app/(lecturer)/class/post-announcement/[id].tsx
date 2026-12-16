import { useMutation } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { useClass, useRoster, courseTitle } from '@/features/classes/services';
import { iso } from '@/features/classes/components/Content';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Result } from '@/components/layout/Resource';
import { Button, TextField } from '@/components/ui';
import { DOCX } from '@/components/ui/Attachments';
import { uploadAttachment } from '@/services/storage/upload';
import { useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, Clock } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

function Toggle({ label, checked, change, hint }: {
  label: string; checked: boolean; change: (value: boolean) => void; hint?: string;
}) {
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked }}
    onPress={() => change(!checked)} style={{ minHeight: hint ? 65 : 52 }}
    className="bg-white rounded-[12px] px-3 justify-center gap-2">
    <View className="flex-row items-center gap-3">
      <View className="w-11 h-6 p-[2px] rounded-full"
        style={{ backgroundColor: checked ? '#2563eb' : '#e2e8f0', alignItems: checked ? 'flex-end' : 'flex-start' }}>
        <View className="w-5 h-5 bg-white rounded-full" />
      </View>
      <Text className="flex-1 text-[14px] leading-5 font-medium text-[#0f172a]">{label}</Text>
    </View>
    {!!hint && <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">{hint}</Text>}
  </Pressable>;
}

export default function LecturerPostAnnouncementScreen() {
  const demo = APP_CONFIG.useMockApi;
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = useClass(demo ? '' : id);
  const cls = course.data;
  const classes = useMockDbStore(s => s.classes);
  const mock = classes.find(c => c.id === id) ?? classes[0];
  const createAnnouncement = useMockDbStore(s => s.createAnnouncement);
  const user = useAuthStore(s => s.user);
  const showToast = useToastStore(s => s.show);
  const [options, setOptions] = useState(false);
  const [title, setTitle] = useState('');
  const [reminder, setReminder] = useState('');
  const [content, setContent] = useState(demo ?
    'Các em ôn tập Chương 1–2 và hoàn thành bài thực hành trước tiết học tới nhé. Thầy sẽ giải đáp các thắc mắc trực tiếp trên lớp.' : '');
  const [file, setFile] = useState<{ asset: DocumentPicker.DocumentPickerAsset; requestId: string }>();
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [recipientMode, setRecipientMode] = useState<'all' | 'individual'>('all');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [skip, setSkip] = useState(0);
  const individual = recipientMode === 'individual';
  const roster = useRoster(id, 'active', !demo && individual, skip);
  const [pinned, setPinned] = useState(true);
  const [scheduled, setScheduled] = useState(false);
  const [disableComments, setDisableComments] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(() => demo ? '15/10/2026' :
    new Date(Date.now() + 31 * 3600000).toISOString().slice(0, 10).split('-').reverse().join('/'));
  const [scheduleTime, setScheduleTime] = useState('07:00');
  const publishAt = iso(scheduleDate.split('/').reverse().join('-') + 'T' + scheduleTime);
  const [warning, setWarning] = useState('');
  const back = () => router.canGoBack() ? router.back() :
    router.replace({ pathname: ROUTES.LECTURER_CLASS.DETAIL, params: { id } });
  const finish = () => {
    showToast(scheduled ? 'Đã hẹn giờ đăng lúc ' + scheduleTime + ', ' + scheduleDate + '.' :
      'Đã đăng thông báo tới bảng tin lớp.', 'success');
    back();
  };
  const post = useWrite('/classes/' + id + '/announcements', finish);
  const [progress, setProgress] = useState(0);
  const upload = useMutation({
    mutationFn: async () => {
      if (!file) return;
      setProgress(0);
      const data = new FormData();
      const { asset, requestId } = file;
      data.append('file', asset.file ?? ({ uri: asset.uri, name: asset.name, type: asset.mimeType } as unknown as Blob));
      return uploadAttachment({ kind: 'announcementDraft', resourceId: id, requestId }, data, useAuthStore.getState, undefined, setProgress);
    },
  });
  const busy = upload.isPending || post.isPending;
  const chooseFile = async () => {
    if (demo) return setAttachmentName(attachmentName ? null : 'Phieu_bai_tap_Ham_so.pdf');
    setWarning('');
    upload.reset();
    if (file) return setFile(undefined);
    try {
      const types = ['image/jpeg', 'image/png', 'application/pdf', DOCX];
      const picked = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
      if (picked.canceled) return;
      const asset = picked.assets[0];
      if (!asset.mimeType || !types.includes(asset.mimeType) || (asset.size ?? 0) > 10 * 1024 * 1024) {
        return setWarning('Chọn JPG, PNG, PDF hoặc DOCX tối đa 10 MB.');
      }
      setFile({ asset, requestId: Crypto.randomUUID() });
    } catch {
      setWarning('Không thể mở tệp. Vui lòng chọn lại.');
    }
  };
  const handleSubmit = async () => {
    if (busy) return;
    if (!content.trim()) return setWarning('Vui lòng nhập nội dung.');
    if (!demo && individual && !recipients.length) return setWarning('Vui lòng chọn sinh viên.');
    if (!demo && scheduled && (!publishAt || Date.parse(publishAt) <= Date.now())) {
      return setWarning('Chọn ngày DD/MM/YYYY và giờ HH:mm trong tương lai (giờ Việt Nam).');
    }
    setWarning('');
    const heading = title.trim() || content.trim().split(/[.!?\n]/)[0].slice(0, 48) || 'Thông báo lớp học';
    if (demo) {
      createAnnouncement(mock.id, user?.fullName ?? mock.lecturerName, heading, content.trim(),
        scheduled ? scheduleTime + ', ' + scheduleDate.slice(0, 5) : undefined, pinned);
      return finish();
    }
    let fileId;
    if (file) {
      try { fileId = await upload.mutateAsync(); } catch { return; }
    }
    if (!user || user.id !== useAuthStore.getState().user?.id) return;
    post.mutate({
      title: heading, content, reminder: reminder.trim() || undefined, pinned, fileId,
      publishAt: scheduled ? publishAt : undefined, commentsDisabled: disableComments,
      recipientIds: individual ? recipients : undefined,
    });
  };
  if (!demo && (!cls || course.error || cls.archived)) return <ScreenContainer key="loading" className="p-5">
    <Result query={course}>{() => <Text>Lớp đã lưu trữ.</Text>}</Result>
    <Button variant="ghost" label="Quay lại" onPress={back} />
  </ScreenContainer>;
  const total = demo ? mock.studentCount : cls?._count.enrollments;
  const filename = demo ? attachmentName : file?.asset.name;
  return (
    <ScreenContainer className="bg-white" bottomSafeArea>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          disabled={busy} onPress={back}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] leading-[18px] font-semibold text-[#0f172a]">Đăng thông báo</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Tùy chọn thông báo" onPress={() => setOptions(!options)}
          className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        pointerEvents={busy ? "none" : "auto"} keyboardShouldPersistTaps="handled" className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] leading-[34px] font-bold text-[#0f172a]">Gửi điều cần nhắn</Text>
        <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">
          {demo ? mock.code + ' – ' + mock.name : cls && courseTitle(cls)} · {user?.fullName}
        </Text>

        {options && <>
          <TextField label="Tiêu đề" placeholder="Tiêu đề" value={title} onChangeText={setTitle} maxLength={160} />
          <TextField label="Lưu ý khi vào lớp" value={reminder} onChangeText={setReminder} multiline />
        </>}
        {/* Nội dung * */}
        <View className="gap-2">
          <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Nội dung *</Text>
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-[13px] min-h-[128px]">
            <TextInput
              accessibilityLabel="Nội dung" maxLength={10000} editable={!busy} value={content}
              onChangeText={value => { setContent(value); setWarning(''); }}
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
          onPress={chooseFile} accessibilityRole="button" accessibilityLabel="Thêm ảnh hoặc tài liệu đính kèm"
          className="bg-[#dbeafe] rounded-[12px] p-4 min-h-[107px] items-center justify-center gap-1.5"
        >
          <Image source={require('@/assets/figma/class-upload.svg')} style={{ width: 24, height: 24 }} />
          <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a] text-center">
            {filename ?? 'Thêm ảnh hoặc tài liệu đính kèm'}
          </Text>
          <Text className="font-sans text-[12px] text-[#475569] text-center">
            {filename
              ? 'Đã chọn · Chạm để gỡ bỏ'
              : 'JPG, PNG, PDF hoặc DOCX · Tối đa 10 MB'}
          </Text>
        </Pressable>

        {/* Người nhận */}
        <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Người nhận</Text>
        <View className="flex-row h-[44px] items-center gap-2">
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

        {!demo && individual && <View className="bg-white p-3 rounded-[12px] gap-2">
          <Text className="font-semibold text-ink-primary">Đã chọn {recipients.length} sinh viên</Text>
          <Result query={roster} empty="Chưa có sinh viên.">{members => members.map(({student}) => {
            const selected = recipients.includes(student.id);
            return <Pressable key={student.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected }}
              onPress={() => { setWarning(''); setRecipients(ids => selected ? ids.filter(key => key !== student.id) : [...ids, student.id]); }}
              className="min-h-[44px] justify-center">
              <Text className={selected ? 'font-semibold text-primary' : 'text-ink-primary'}>
                {selected ? '✓ ' : ''}{student.fullName} · {student.studentCode || student.id.slice(0, 8)}
              </Text>
            </Pressable>;
          })}</Result>
          {skip > 0 && <Button label="Trang trước" variant="ghost" onPress={() => setSkip(skip - 50)} />}
          {skip + 50 < (total ?? 0) && <Button label="Trang sau" variant="ghost" onPress={() => setSkip(skip + 50)} />}
        </View>}
        <Toggle label="Ghim thông báo" checked={pinned} change={setPinned} />
        <Toggle label="Hẹn giờ đăng" checked={scheduled} change={setScheduled}
          hint={scheduled ? 'Đăng lúc ' + scheduleTime + ', ' + scheduleDate.slice(0, 5) : 'Tắt để đăng ngay sau khi xác nhận.'} />

        {/* F062 Schedule Date/Time Pickers & Banner */}
        {scheduled && (
          <>
            <View className="flex-row gap-2">
              <View className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2">
                <Calendar size={16} color={NetHocColors.textSecondary} />
                <TextInput
                  accessibilityLabel="Ngày đăng" value={scheduleDate}
                  onChangeText={setScheduleDate}
                  className="font-sans flex-1 text-[14px] text-[#0f172a]"
                />
              </View>
              <View className="flex-1 h-[52px] bg-white border border-[#e2e8f0] rounded-[12px] px-3 flex-row items-center gap-2">
                <Clock size={16} color={NetHocColors.textSecondary} />
                <TextInput
                  accessibilityLabel="Giờ đăng" value={scheduleTime}
                  onChangeText={setScheduleTime}
                  className="font-sans flex-1 text-[14px] text-[#0f172a]"
                />
              </View>
            </View>

            <View className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
              <Text className="font-sans text-[18px] text-[#0f172a]">↗</Text>
              <Text className="flex-1 text-[14px] leading-[18px] font-semibold text-[#0f172a]">
                Đăng lúc {scheduleTime}, {scheduleDate.slice(0, 5)}
              </Text>
            </View>
          </>
        )}

        <Toggle label="Tắt bình luận" checked={disableComments} change={setDisableComments} />

        <Text className="font-sans text-[12px] text-[#475569]">
          Thông báo sẽ được gửi đến{' '}
          {recipientMode === 'all' ? `${total} sinh viên trong lớp.` : 'sinh viên đã chọn.'}
        </Text>
      </ScrollView>

      {/* Fixed Primary Action Pill */}
      <View className={scheduled ? 'bg-white px-5 pt-3 pb-5 web:pb-[48px]' : 'bg-white px-5 pt-3 pb-5 web:pb-[44px]'}>
        {!!(warning || upload.error || post.error) && <Text accessibilityRole="alert" className="text-danger pb-2">
          {warning || (upload.error ? 'Không thể tải tệp. Kiểm tra định dạng và thử lại.' : errorMessage(post.error))}
        </Text>}
        <Pressable
          disabled={busy} accessibilityRole="button" onPress={handleSubmit}
          className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">
            {upload.isPending ? 'Đang tải ' + progress + '%' : post.isPending ? 'Đang gửi…' : scheduled ? 'Hẹn giờ' : 'Đăng'}
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}
