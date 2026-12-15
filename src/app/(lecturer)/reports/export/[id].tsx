import { useClass } from '@/features/classes/services';
import { apiClient } from '@/services/api/client';
import { errorMessage } from '@/services/api/query';
import { useAuthStore } from '@/store/useAuthStore';
import { BottomSheet, Button, TextField } from '@/components/ui';
import { useMutation } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, CheckCircle2, ChevronDown } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

type ExportState = 'idle' | 'exporting' | 'done' | 'error';

/**
 * F086 (Xuất báo cáo: Mặc định / Đang xuất / Hoàn tất) + F086-E (Thất bại)
 */
export default function ExportReportScreen() {
  const { id, from, to } = useLocalSearchParams<{ id?: string; from?: string; to?: string }>();
  return <ExportScreen key={id} classId={id ?? ''} initialFrom={from ?? ''} initialTo={to ?? ''} />;
}

function ExportScreen({ classId, initialFrom, initialTo }: {
  classId: string; initialFrom: string; initialTo: string;
}) {
  const demo = APP_CONFIG.useMockApi;
  const course = useClass(demo ? '' : classId);
  const userId = useAuthStore((s) => s.user?.id);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [periodOpen, setPeriodOpen] = useState(false);

  const [includeGrades, setIncludeGrades] = useState(true);
  const [includeAttendance, setIncludeAttendance] = useState(true);
  const [includeSubmissions, setIncludeSubmissions] = useState(true);
  const [format, setFormat] = useState<'pdf' | 'excel'>('pdf');
  const [exportState, setExportState] = useState<ExportState>('idle');
  const [progress, setProgress] = useState(65);

  // Prototype AFTER_DELAY: Đang xuất -> Hoàn tất
  useEffect(() => {
    if (!demo || exportState !== 'exporting') return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setExportState('done');
          return 100;
        }
        return Math.min(100, prev + 18);
      });
    }, 700);
    return () => clearInterval(timer);
  }, [demo, exportState]);

  const includedLabels = [
    includeGrades ? 'Điểm' : null,
    includeAttendance ? 'Chuyên cần' : null,
    includeSubmissions ? 'Bài nộp' : null,
  ].filter(Boolean);

  const fileExt = format === 'pdf' ? 'pdf' : 'xlsx';
  const mime = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const fileName = demo ? `Bao_cao_MAT101.01_05-14-10-2026.${fileExt}` : 'nethoc-report.' + fileExt;
  const exportTask = useMutation({
    mutationFn: async () => {
      const sections = [
        includeGrades && 'grades',
        includeAttendance && 'attendance',
        includeSubmissions && 'submissions',
      ].filter(Boolean).join(',');
      const params = new URLSearchParams({ sections });
      if (from) params.set('from', from + 'T00:00:00+07:00');
      if (to) params.set('to', to + 'T00:00:00+07:00');
      const bytes = await apiClient.get<ArrayBuffer>(
        '/classes/' + classId + '/export/' + fileExt + '?' + params,
        { binary: true },
      );
      return { bytes, mime, fileName, owner: userId, retrievedAt: new Date() };
    },
  });
  const state: ExportState = demo ? exportState : exportTask.isPending ? 'exporting'
    : exportTask.isError ? 'error' : exportTask.data ? 'done' : 'idle';
  const startExport = () => {
    if (includedLabels.length === 0) {
      showPreset('required', 'Vui lòng chọn ít nhất 1 nội dung báo cáo');
      return;
    }
    if (!demo) {
      exportTask.mutate();
      return;
    }
    setProgress(65);
    setExportState('exporting');
  };
  const openFile = async (share: boolean) => {
    const file = exportTask.data;
    if (demo) {
      showPreset(share ? 'share' : format === 'pdf' ? 'pdf' : 'excel');
      return;
    }
    if (!file?.owner || useAuthStore.getState().user?.id !== file.owner) return;
    try {
      if (Platform.OS === 'web') {
        const blob = new Blob([file.bytes], { type: file.mime });
        const nativeFile = new globalThis.File([blob], file.fileName, { type: file.mime });
        if (share && navigator.canShare?.({ files: [nativeFile] })) {
          await navigator.share({ files: [nativeFile] });
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = file.fileName;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        const temp = new File(Paths.cache, file.fileName);
        try {
          await temp.write(new Uint8Array(file.bytes));
          await Sharing.shareAsync(temp.uri, { mimeType: file.mime });
        } finally {
          if (temp.exists) temp.delete();
        }
      }
    } catch {
      showToast('Không thể mở báo cáo. Vui lòng thử lại.', 'error');
    }
  };
  const isLocked = state === 'exporting';
  const reset = () => {
    if (!demo) exportTask.reset();
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-white px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Xuất báo cáo</Text>
        <Pressable
          disabled={!demo}
          onPress={() =>
            setExportState((s) => (s === 'error' ? 'idle' : 'error'))
          }
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 150, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            {state === 'error'
              ? 'Chưa thể xuất báo cáo'
              : state === 'done'
                ? 'Báo cáo đã sẵn sàng'
                : 'Chọn nội dung báo cáo'}
          </Text>
          {exportState !== 'error' ? (
            <Text className="text-[13px] text-[#475569]">
              Lưu kết quả để theo dõi và trao đổi với lớp.
            </Text>
          ) : null}
        </View>

        {/* Exporting Progress Card (F086 Đang xuất) */}
        {state === 'exporting' ? (
          <Pressable
            disabled={!demo}
            onPress={() => setExportState('error')}
            className="gap-2.5 rounded-[18px] bg-white p-4">
            <Text className="text-[16px] font-bold text-[#0f172a]">
              Đang tạo file {format === 'pdf' ? 'PDF' : 'Excel'}
            </Text>
            <View className="h-[6px] overflow-hidden rounded-full bg-[#e2e8f0]">
              <View
                className="h-full rounded-full bg-[#2563eb]"
                style={{ width: demo ? `${progress}%` : '30%' }}
              />
            </View>
            <Text className="text-[12px] text-[#475569]">
              {demo ? progress + '% · Đang tổng hợp chuyên cần' : 'Đang tổng hợp dữ liệu'}
            </Text>
          </Pressable>
        ) : null}

        {/* Done Card (F086 Hoàn tất) */}
        {state === 'done' ? (
          <View className="gap-2.5 rounded-[20px] bg-white p-4">
            <View className="flex-row items-center gap-1.5">
              <Check size={16} color="#15803d" />
              <Text className="text-[14px] font-bold text-[#15803d]">
                Xuất báo cáo thành công
              </Text>
            </View>
            <Text className="text-[14px] font-semibold text-[#0f172a]">{fileName}</Text>
            <Text className="text-[12px] text-[#475569]">
              {demo ? (format === 'pdf' ? 'PDF · 240 KB' : 'XLSX · 86 KB') + ' · 14/10/2026, 09:41' : exportTask.data && Math.ceil(exportTask.data.bytes.byteLength / 1024) + ' KB · ' + exportTask.data.retrievedAt.toLocaleString('vi-VN')}
            </Text>
            <Text className="text-[12px] text-[#475569]">{includedLabels.join(' · ')}</Text>
            <Pressable
              onPress={() => void openFile(true)}
              className="mt-1 h-[46px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
              <Text className="text-[14px] font-semibold text-[#2563eb]">Chia sẻ</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Error Card (F086-E Thất bại) */}
        {state === 'error' ? (
          <View className="gap-1.5 rounded-[16px] bg-[#fee2e2] p-4">
            <Text className="text-[14px] font-bold text-[#0f172a]">Xuất báo cáo thất bại</Text>
            <Text className="text-[13px] leading-[19px] text-[#475569]">
              Chưa tạo được tệp. Kiểm tra kết nối rồi thử lại; các lựa chọn của bạn vẫn được giữ.
            </Text>
          </View>
        ) : null}

        {/* Lớp học */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Lớp học</Text>
          <View className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <Text className="text-[14px] text-[#475569]">
              {demo ? 'MAT101.01 – Toán cao cấp · 40 sinh viên' : course.data
                ? course.data.name + ' · ' + course.data._count.enrollments + ' sinh viên'
                : course.error ? errorMessage(course.error) : classId ? 'Đang tải lớp…' : 'Chưa chọn lớp'}
            </Text>
            <ChevronDown size={18} color={NetHocColors.primary} />
          </View>
        </View>

        {/* Khoảng thời gian */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Khoảng thời gian</Text>
          <Pressable
            disabled={demo || isLocked}
            accessibilityRole="button"
            onPress={() => setPeriodOpen(true)}
            className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <Text className="text-[14px] text-[#475569]">
              {demo ? '05–14/10/2026' : [from, to].filter(Boolean).join(' – ') || 'Toàn bộ thời gian'}
            </Text>
            <ChevronDown size={18} color={NetHocColors.primary} />
          </Pressable>
        </View>

        {/* Nội dung checkboxes */}
        <View className="gap-2.5">
          <Text className="text-[16px] font-bold text-[#0f172a]">Nội dung</Text>
          {(
            [
              { key: 'grades', label: 'Điểm', value: includeGrades, toggle: () => setIncludeGrades((v) => !v) },
              { key: 'att', label: 'Chuyên cần', value: includeAttendance, toggle: () => setIncludeAttendance((v) => !v) },
              { key: 'sub', label: 'Bài nộp', value: includeSubmissions, toggle: () => setIncludeSubmissions((v) => !v) },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.key}
              disabled={isLocked}
              onPress={() => { reset(); item.toggle(); }}
              className="flex-row items-center gap-3 rounded-[14px] bg-white px-4 py-3.5"
              style={{ opacity: isLocked ? 0.6 : 1 }}>
              <View
                className={`h-[22px] w-[22px] items-center justify-center rounded-[6px] border ${
                  item.value ? 'border-[#2563eb] bg-white' : 'border-[#cbd5e1] bg-white'
                }`}>
                {item.value ? <Check size={14} color={NetHocColors.primary} /> : null}
              </View>
              <Text className="text-[14px] font-medium text-[#0f172a]">{item.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* PDF | Excel Segmented Control */}
        <View className="gap-2">
          <View className="flex-row rounded-[14px] border border-[#e2e8f0] bg-white p-1">
            {(
              [
                { key: 'pdf', label: 'PDF' },
                { key: 'excel', label: 'Excel' },
              ] as const
            ).map((opt) => {
              const active = format === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  disabled={isLocked}
                  onPress={() => { reset(); setFormat(opt.key); }}
                  className={`h-[44px] flex-1 items-center justify-center rounded-[10px] ${
                    active ? (isLocked ? 'bg-[#e2e8f0]' : 'bg-[#2563eb]') : 'bg-transparent'
                  }`}>
                  <Text
                    className={`text-[14px] font-bold ${
                      active ? (isLocked ? 'text-[#0f172a]' : 'text-white') : 'text-[#0f172a]'
                    }`}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text className="text-[12px] text-[#475569]">
            PDF phù hợp để chia sẻ. Excel phù hợp để phân tích dữ liệu.
          </Text>
        </View>

        {state === 'done' && demo ? (
          <View className="flex-row items-center gap-3 rounded-[14px] border border-[#e2e8f0] bg-white p-3.5">
            <View className="h-[36px] w-[36px] items-center justify-center rounded-[10px] bg-[#dcfce7]">
              <CheckCircle2 size={20} color="#15803d" />
            </View>
            <Text className="flex-1 text-[13px] font-semibold text-[#0f172a]">
              Đã lưu {fileName} vào thiết bị.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Fixed Bottom CTA per ExportState */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
        {state === 'idle' ? (
          <Pressable
            disabled={!demo && !course.data}
            onPress={startExport}
            className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Xuất báo cáo</Text>
          </Pressable>
        ) : null}

        {state === 'exporting' ? (
          <View className="h-[52px] items-center justify-center rounded-[12px] bg-[#475569]">
            <Text className="text-[14px] font-semibold text-white">{demo ? 'Đang xuất · ' + progress + '%' : 'Đang xuất…'}</Text>
          </View>
        ) : null}

        {state === 'done' ? (
          <Pressable
            onPress={() => void openFile(false)}
            className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Mở file</Text>
          </Pressable>
        ) : null}

        {state === 'error' ? (
          <>
            <Pressable
              disabled={!demo && !course.data}
            onPress={startExport}
              className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
              <Text className="text-[14px] font-semibold text-white">Thử xuất lại</Text>
            </Pressable>
            <Pressable
              onPress={() => router.back()}
              className="h-[52px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
              <Text className="text-[14px] font-semibold text-[#2563eb]">Quay lại báo cáo</Text>
            </Pressable>
          </>
        ) : null}
      </View>
      <BottomSheet visible={periodOpen} title="Chọn khoảng thời gian" onClose={() => setPeriodOpen(false)}>
        <View className="gap-3">
          <TextField label="Từ ngày" value={from} placeholder="YYYY-MM-DD" onChangeText={(v) => { reset(); setFrom(v); }} />
          <TextField label="Đến trước ngày" value={to} placeholder="YYYY-MM-DD" onChangeText={(v) => { reset(); setTo(v); }} />
          <Button label="Áp dụng" onPress={() => setPeriodOpen(false)} />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
