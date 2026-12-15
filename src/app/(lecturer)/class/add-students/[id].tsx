import { Students } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CloudUpload } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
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

export default function LecturerAddStudentsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Students />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const cls = useMemo(
    () => classes.find((c) => c.id === id) ?? classes[0],
    [classes, id]
  );

  const [contactInput, setContactInput] = useState('');
  const [showErrorState, setShowErrorState] = useState(false);
  const [manualRows, setManualRows] = useState<PreviewRow[]>([]);

  const handleAddManual = () => {
    const val = contactInput.trim();
    if (!val) {
      showPreset('required');
      return;
    }
    const isValidEmail = val.includes('@') && val.includes('.');
    const isValidPhone = /^\d{10}$/.test(val.replace(/\s+/g, ''));
    const valid = isValidEmail || isValidPhone;

    setManualRows((prev) => [
      {
        id: `m-${Date.now()}`,
        name: val.includes('@') ? val.split('@')[0] : 'Sinh viên mới',
        contact: val,
        valid,
        errorText: valid ? undefined : '! Định dạng email hoặc SĐT chưa hợp lệ',
      },
      ...prev,
    ]);
    if (!valid) setShowErrorState(true);
    setContactInput('');
  };

  const rows = useMemo(() => {
    return showErrorState
      ? [...manualRows, ...VALID_ROWS, ...ERROR_ROWS]
      : [...manualRows.filter((r) => r.valid), ...VALID_ROWS];
  }, [manualRows, showErrorState]);

  const validTotalCount = 38 + manualRows.filter((r) => r.valid).length;
  const errorCount = showErrorState ? 2 + manualRows.filter((r) => !r.valid).length : 0;

  if (!cls) return null;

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
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Thêm sinh viên</Text>
        <View className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] font-bold text-[#0f172a]">Mời sinh viên vào lớp</Text>
        <Text className="text-[14px] text-[#475569]">
          {cls.code} – {cls.name} · Nhập liên hệ hoặc tải danh sách.
        </Text>

        {/* Manual Input */}
        <View className="gap-1.5 mt-1">
          <Text className="text-[14px] font-semibold text-[#0f172a]">Nhập email/SĐT</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              value={contactInput}
              onChangeText={setContactInput}
              placeholder="Ví dụ: minhanh@truong.vn"
              placeholderTextColor={NetHocColors.textSecondary}
              autoCapitalize="none"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        <Pressable
          onPress={handleAddManual}
          className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-[#2563eb]">+ Thêm vào danh sách</Text>
        </Pressable>

        <Text className="text-[12px] text-[#475569] mt-2">HOẶC NHẬP NHIỀU SINH VIÊN</Text>

        {/* Excel Upload Zone */}
        <View className="bg-[#dbeafe] border border-dashed border-[#cbd5e1] rounded-[12px] p-5 items-center gap-2">
          <CloudUpload size={24} color={NetHocColors.primary} />
          <Text className="text-[14px] font-semibold text-[#0f172a] text-center">
            Danh_sach_{cls.code}.xlsx
          </Text>
          <Text className="text-[12px] text-[#475569] text-center">
            Đã chọn · 40 dòng · 24 KB
          </Text>
          <Pressable
            onPress={() => setShowErrorState((v) => !v)}
            className="bg-white px-4 py-1.5 rounded-full mt-1"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Đổi tệp</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => showPreset('excel')}>
          <Text className="text-[14px] font-semibold text-[#2563eb]">Tải file mẫu Excel ↓</Text>
        </Pressable>

        {/* Status Banner */}
        {showErrorState ? (
          <>
            <View className="bg-[#fee2e2] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
              <Text className="text-[18px] text-[#b91c1c] font-bold">!</Text>
              <Text className="flex-1 text-[14px] font-semibold text-[#b91c1c]">
                40 dòng · {validTotalCount} hợp lệ · {errorCount} dòng lỗi
              </Text>
            </View>

            <Pressable
              onPress={() => {
                setShowErrorState(false);
                setManualRows((prev) => prev.filter((r) => r.valid));
                showToast('Đã bỏ qua các dòng lỗi trong danh sách.', 'info');
              }}
              className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#2563eb]">Bỏ qua dòng lỗi</Text>
            </Pressable>
          </>
        ) : (
          <View className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
            <Text className="text-[18px] text-[#0f172a]">↗</Text>
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              40 dòng · {validTotalCount} hợp lệ · 2 dòng cần kiểm tra
            </Text>
          </View>
        )}

        {/* Preview Table */}
        <Text className="text-[19px] font-bold text-[#0f172a] mt-1">Xem trước danh sách</Text>

        <View className="rounded-[12px] overflow-hidden border border-[#e2e8f0]">
          {/* Table Heading */}
          <View className="bg-[#dbeafe] p-3 flex-row gap-2">
            <Text className="w-[118px] text-[12px] text-[#0f172a]">Họ tên</Text>
            <Text className="flex-1 text-[12px] text-[#0f172a]">Email/SĐT · Hợp lệ</Text>
          </View>

          {/* Table Rows */}
          {rows.map((row) => (
            <View
              key={row.id}
              className={`p-3 flex-row gap-2 border-b border-[#e2e8f0] ${
                row.valid ? 'bg-white' : 'bg-[#fee2e2]'
              }`}
            >
              <Text className="w-[118px] text-[14px] text-[#0f172a]">{row.name}</Text>
              <View className="flex-1 gap-1">
                <Text className="text-[14px] text-[#475569]">{row.contact}</Text>
                <Text
                  className={`text-[12px] ${row.valid ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}
                >
                  {row.valid ? '✓ Hợp lệ' : row.errorText}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <Text className="text-[12px] text-[#475569] leading-[18px]">
          Hiển thị {rows.length}/40 dòng · {validTotalCount} sinh viên hợp lệ sẽ được thêm. Hai
          dòng lỗi không được nhập.
        </Text>
      </ScrollView>

      {/* Fixed Primary Action */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-5">
        <Pressable
          onPress={() => {
            showToast(`Đã thêm ${validTotalCount} sinh viên vào lớp ${cls.code}.`, 'success');
            router.back();
          }}
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">
            Thêm {validTotalCount} sinh viên
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
