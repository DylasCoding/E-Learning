import { useMutation } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Result } from '@/components/layout/Resource';
import { courseTitle, useClass } from '@/features/classes/services';
import { apiClient } from '@/services/api/client';
import { errorMessage } from '@/services/api/query';
import { useWrite } from '@/services/api/resources';
import type { ApiResponse } from '@/types';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

interface PreviewRow {
  id: string;
  name: string;
  contact: string;
  valid: boolean;
  errorText?: string;
}

const VALID_ROWS: PreviewRow[] = [
  { id: 'r1', name: 'Nguyễn Minh Anh', contact: 'minhanh@truong.vn', valid: true },
  { id: 'r2', name: 'Trần Gia Bảo', contact: '0912345678', valid: true },
  { id: 'r3', name: 'Lê Hoàng Nam', contact: 'nam@truong.vn', valid: true },
];

const ERROR_ROWS: PreviewRow[] = [
  {
    id: 'e1',
    name: 'Phạm Ngọc Hà',
    contact: 'ngoch@',
    valid: false,
    errorText: '! Email sai định dạng',
  },
  {
    id: 'e2',
    name: 'Vũ Đức Huy',
    contact: '09123',
    valid: false,
    errorText: '! SĐT phải có 10 số',
  },
];

const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
type Input = Pick<PreviewRow, 'name' | 'contact'>;
const input = ({ name, contact }: Input) => ({ name, contact });

export default function LecturerAddStudentsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const demo = APP_CONFIG.useMockApi;
  const course = useClass(demo ? '' : id);
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);
  const cls = demo ? classes.find((c) => c.id === id) ?? classes[0] : course.data;
  const path = '/classes/' + id + '/invitations';
  const [contactInput, setContactInput] = useState('');
  const [showErrorState, setShowErrorState] = useState(false);
  const [rows, setRows] = useState<PreviewRow[]>(demo ? [...VALID_ROWS, ...ERROR_ROWS] : []);
  const [sheet, setSheet] = useState<{ name: string; size: number; count: number; kept: number }>();
  const errorCount = rows.filter(r => !r.valid).length;
  const validTotalCount = rows.length - errorCount;

  const invite = useWrite<{ invited: number }>(path, (data) => {
    showToast(`Đã mời ${data.invited} sinh viên. Đang chờ phản hồi.`, 'success');
    router.back();
  });
  const preview = useMutation({
    mutationFn: async (chooseFile: boolean | 'refresh') => {
      if (demo) {
        if (chooseFile) return { items: [...VALID_ROWS, ...ERROR_ROWS] };
        const value = contactInput.trim();
        const valid = /^0\d{9}$/.test(value) || /^[^@\s]+@[^@\s]+\.\S+$/.test(value);
        return { items: [...rows, { name: '', contact: value, valid, errorText: 'Liên hệ không hợp lệ' }] };
      }
      const check = async (body: FormData | Input[]) =>
        (await apiClient.post<ApiResponse<PreviewRow[]>>(path + '/preview', body)).data;
      if (chooseFile === 'refresh') return { items: await check(rows.map(input)) };
      if (!chooseFile && rows.length >= 200) {
        showToast('Danh sách có tối đa 200 dòng.', 'error');
        return;
      }
      if (!chooseFile) return { items: await check([...rows.map(input), { name: '', contact: contactInput.trim() }]) };
      const result = await DocumentPicker.getDocumentAsync({ type: mime, copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      if (!/\.xlsx$/i.test(file.name) || (file.size ?? 0) > 1024 * 1024) {
        showToast('Chọn file .xlsx tối đa 1 MB.', 'error');
        return;
      }
      const form = new FormData();
      form.append('file', file.file ?? ({ uri: file.uri, name: file.name, type: mime } as unknown as Blob));
      const items = await check(form);
      const manual = rows.slice(sheet?.kept ?? 0);
      if (items.length + manual.length > 200) {
        showToast('Danh sách và liên hệ nhập tay có tối đa 200 dòng.', 'error');
        return;
      }
      return {
        items: manual.length ? await check([...items, ...manual].map(input)) : items,
        file: { name: file.name, size: file.size ?? file.file?.size ?? 0, count: items.length, kept: items.length },
      };
    },
    onSuccess: (result, chooseFile) => {
      if (!result) return;
      invite.reset();
      setRows(result.items.map((row, i) => ({ ...row, id: String(i) })));
      if ('file' in result && result.file) setSheet(result.file);
      if (!chooseFile) setContactInput('');
      setShowErrorState(chooseFile !== true && result.items.some(row => !row.valid));
    },
  });
  const busy = invite.isPending || preview.isPending;
  const template = useMutation({
    mutationFn: async () => {
      if (demo) return;
      const bytes = await apiClient.get<ArrayBuffer>(path + '/template', { binary: true });
      const name = 'Danh_sach.xlsx';
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([bytes], { type: mime }));
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      } else {
        const file = new File(Paths.cache, name);
        try {
          await file.write(new Uint8Array(bytes));
          await Sharing.shareAsync(file.uri, { mimeType: mime });
        } finally {
          if (file.exists) file.delete();
        }
      }
    },
  });
  const submit = () => {
    if (errorCount) return setShowErrorState(true);
    if (demo) return router.back();
    invite.mutate(rows.map(input));
  };
  if (!cls) return <ScreenContainer><Result query={course}>{() => null}</Result></ScreenContainer>;
  if (!demo && course.data?.archived) return <ScreenContainer><Text>Lớp đã lưu trữ</Text></ScreenContainer>;
  return (
    <ScreenContainer className="bg-white" bottomSafeArea>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Thêm sinh viên</Text>
        <Pressable accessibilityLabel="Tải file mẫu" onPress={() => template.mutate()}
          disabled={template.isPending} className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] leading-[34px] font-bold text-[#0f172a]">Mời sinh viên vào lớp</Text>
        <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">
          {courseTitle(cls)} · Nhập liên hệ hoặc tải danh sách.
        </Text>

        {/* Manual Input */}
        <View className="gap-1.5">
          <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Nhập email/SĐT</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              value={contactInput} maxLength={254} editable={!busy}
              onChangeText={setContactInput}
              placeholder="Ví dụ: minhanh@truong.vn"
              placeholderTextColor="#0f172a"
              autoCapitalize="none"
              className="font-sans text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        <Pressable
          disabled={busy || !contactInput.trim()} onPress={() => preview.mutate(false)}
          className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-[#2563eb]">+ Thêm vào danh sách</Text>
        </Pressable>

        <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">HOẶC NHẬP NHIỀU SINH VIÊN</Text>

        <Pressable accessibilityLabel="Chọn danh sách Excel" disabled={busy}
          onPress={() => preview.mutate(true)}
          className="bg-[#dbeafe] rounded-[12px] min-h-[135px] p-4 justify-center items-center gap-2">
          <Image source={require('@/assets/figma/class-upload.svg')} style={{ width: 20, height: 20 }} />
          <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a] text-center">
            {preview.isPending ? 'Đang kiểm tra…' : sheet?.name ?? 'Chọn danh sách Excel'}
          </Text>
          <Text className="font-sans text-[12px] leading-[17px] text-[#475569] text-center">
            {sheet ? `Đã chọn · ${sheet.count} dòng · ${Math.ceil(sheet.size / 1024)} KB` : 'File .xlsx · Tối đa 1 MB và 200 dòng'}
          </Text>
          <Text className="bg-white px-4 py-1 rounded-full text-[14px] font-semibold text-[#2563eb]">
            {sheet ? 'Đổi tệp' : 'Chọn tệp'}
          </Text>
        </Pressable>

        <Pressable disabled={template.isPending} onPress={() => template.mutate()}>
          <Text className="text-[14px] leading-[18px] font-semibold text-[#2563eb]">Tải file mẫu Excel ↓</Text>
        </Pressable>
        {template.error && <Text accessibilityRole="alert" className="text-danger">Không tải được file mẫu. Hãy thử lại.</Text>}
        {preview.error && <Text accessibilityRole="alert" className="text-danger">{errorMessage(preview.error)}</Text>}

        {rows.length > 0 && <>
        {showErrorState && errorCount ? (
          <>
            <View className="bg-[#fee2e2] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
              <Text className="text-[18px] text-[#b91c1c] font-bold">!</Text>
              <Text className="flex-1 text-[14px] font-semibold text-[#b91c1c]">
                {rows.length} dòng · {validTotalCount} hợp lệ · {errorCount} dòng lỗi
              </Text>
            </View>

            <Pressable
              disabled={busy}
              onPress={() => {
                setShowErrorState(false);
                if (sheet) setSheet({ ...sheet, kept: rows.slice(0, sheet.kept).filter(r => r.valid).length });
                setRows(rows.filter(r => r.valid));
                showToast('Đã bỏ qua các dòng lỗi trong danh sách.', 'info');
              }}
              className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#2563eb]">Bỏ qua dòng lỗi</Text>
            </Pressable>
          </>
        ) : (
          <Pressable disabled={!errorCount || busy} onPress={() => setShowErrorState(true)} className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
            <Text className="font-sans text-[18px] text-[#0f172a]">↗</Text>
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              {rows.length} dòng · {validTotalCount} hợp lệ · {errorCount} dòng cần kiểm tra
            </Text>
          </Pressable>
        )}

        {/* Preview Table */}
        <Text className="text-[19px] leading-[23px] font-bold text-[#0f172a]">Xem trước danh sách</Text>

        <View className="rounded-[12px] overflow-hidden border border-[#e2e8f0]">
          {/* Table Heading */}
          <View className="bg-[#dbeafe] p-3 flex-row gap-2">
            <Text className="font-sans w-[118px] text-[12px] text-[#0f172a]">Họ tên</Text>
            <Text className="font-sans flex-1 text-[12px] text-[#0f172a]">Email/SĐT · Hợp lệ</Text>
          </View>

          {/* Table Rows */}
          {rows.map((row, index) => (
            <View
              key={row.id}
              className={`p-3 flex-row gap-2 border-b border-[#e2e8f0] ${
                row.valid ? 'bg-white' : 'bg-[#fee2e2]'
              }`}
            >
              <Text className="font-sans w-[118px] text-[14px] text-[#0f172a]">{row.name || '—'}</Text>
              <View className="flex-1 gap-1">
                <Text className="font-sans text-[14px] text-[#475569]">{row.contact}</Text>
                <Text
                  className={`text-[12px] ${row.valid ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}
                >
                  {row.valid ? '✓ Hợp lệ' : row.errorText}
                </Text>
              </View>
              <Pressable accessibilityLabel={`Bỏ dòng ${index + 1}`} hitSlop={8}
                disabled={busy} onPress={() => {
                  if (sheet && index < sheet.kept) setSheet({ ...sheet, kept: sheet.kept - 1 });
                  setRows(rows.filter(r => r.id !== row.id));
                  invite.reset();
                }}>
                <Text className="font-sans text-ink-secondary text-[18px]">×</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <Text className="font-sans text-[12px] text-[#475569] leading-[18px]">
          {validTotalCount} sinh viên hợp lệ sẽ nhận lời mời. Sinh viên cần xác nhận để tham gia lớp.
        </Text>
        </>}
      </ScrollView>

      <View className="bg-[#f8fafc] px-5 pt-3 pb-[44px]">
        {invite.error && <View className="gap-1 mb-2">
          <Text accessibilityRole="alert" className="text-danger">{errorMessage(invite.error)}</Text>
          <Pressable disabled={busy} onPress={() => preview.mutate('refresh')}>
            <Text className="text-primary py-2">Kiểm tra lại danh sách</Text>
          </Pressable>
        </View>}
        <Pressable onPress={submit} disabled={busy || !rows.length || (showErrorState && !!errorCount)}
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center">
          <Text className="text-[14px] font-semibold text-white">
            {invite.isPending ? 'Đang gửi lời mời…' : `Thêm ${validTotalCount} sinh viên`}
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}
