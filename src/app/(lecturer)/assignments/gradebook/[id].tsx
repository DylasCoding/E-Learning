import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, Clock, Download } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { formatScoreVi } from '@/features/lecturer/phase7MockData';
import { useEditable, useGradebook, type LiveGradebookRow } from '@/features/live/lecturer';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

type ColumnKey = string;

/** Offline fixtures weight BT1/BT2/KT 20/30/50; live rows use the report's released average. */
function computeWeightedAvg(row: LiveGradebookRow): number | null {
  if (row.average !== null && row.average !== undefined) return row.average;
  const [bt1, bt2, kt] = [row.bt1, row.bt2, row.kt] as (number | null | undefined)[];
  if (bt1 == null || bt2 == null || kt == null) return null;
  return Number((bt1 * 0.2 + bt2 * 0.3 + kt * 0.5).toFixed(1));
}

/**
 * F082 — Sổ điểm lớp (Bảng ma trận cuộn ngang có cột Sinh viên cố định + Chạm ô điểm để sửa + TOAST excel)
 */
export default function ClassGradebookScreen() {
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const live = !APP_CONFIG.useMockApi;
  const cls = classes.find((c) => c.id === id) ?? classes.find((c) => c.status === 'active');
  const { data: book } = useGradebook(cls?.id);
  const COLUMN_META = book.columns;
  const [rows, setRows] = useEditable(book.rows);
  const [editingCell, setEditingCell] = useState<{
    rowId: string;
    studentName: string;
    col: ColumnKey;
    colLabel: string;
  } | null>(null);
  const [cellInput, setCellInput] = useState('');

  const openCellEditor = (row: LiveGradebookRow, col: ColumnKey, colLabel: string) => {
    if (live) {
      showToast('Điểm được sửa trong màn Chấm bài để giữ lịch sử chấm.', 'info');
      return;
    }
    const val = row[col] as number | null;
    setCellInput(val !== null ? String(val).replace('.', ',') : '');
    setEditingCell({ rowId: row.id, studentName: row.studentName, col, colLabel });
  };

  const handleSaveCell = () => {
    if (!editingCell) return;
    const trimmed = cellInput.trim();
    const parsed = trimmed === '' ? null : Math.min(10, Math.max(0, Number(trimmed.replace(',', '.'))));
    if (trimmed !== '' && Number.isNaN(parsed)) {
      showPreset('required', 'Điểm phải nằm trong khoảng 0 đến 10');
      return;
    }

    setRows((prev) =>
      prev.map((r) => (r.id === editingCell.rowId ? { ...r, [editingCell.col]: parsed } : r))
    );
    showToast(`Đã cập nhật điểm ${editingCell.colLabel} cho ${editingCell.studentName}`, 'success');
    setEditingCell(null);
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
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Sổ điểm lớp</Text>
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_ASSIGNMENTS.QUIZ_RESULT,
              params: { id: 'lasg-3' },
            })
          }
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 130, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            Sổ điểm học phần.
          </Text>
          <Text className="text-[13px] text-[#475569]">
            Học kỳ I · 2026–2027 · Sau chấm & công bố
          </Text>
        </View>

        {/* Class Dropdown */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Lớp học phần</Text>
          <View className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <Text className="text-[14px] text-[#0f172a]">
              {live ? `${cls?.name ?? ''} · ${cls?.code ?? ''}` : 'Thiết kế UI/UX căn bản · UX01'}
            </Text>
            <ChevronDown size={18} color={NetHocColors.primary} />
          </View>
          <Text className="text-[12px] text-[#475569]">
            {live ? rows.length : 40} sinh viên · {COLUMN_META.length} bài tính điểm · Thang 10
          </Text>
        </View>

        {/* Instruction Banner */}
        <View className="gap-1 rounded-[18px] bg-[#dbeafe] p-4">
          <Text className="text-[14px] font-bold text-[#0f172a]">Chạm ô điểm để sửa</Text>
          <Text className="text-[13px] leading-[19px] text-[#475569]">
            Tên sinh viên giữ cố định khi cuộn ngang. Ô chưa có điểm không tính là 0; TB chờ đủ
            các bài có trọng số.
          </Text>
        </View>

        {/* 2D Matrix Table: Frozen left student column + horizontal scrollable score columns */}
        <View className="flex-row overflow-hidden rounded-[20px] border border-[#e2e8f0] bg-white">
          {/* Frozen Left Column: Sinh viên */}
          <View className="w-[126px] border-r border-[#e2e8f0]">
            <View className="h-[54px] justify-center bg-[#dbeafe] px-3">
              <Text className="text-[13px] font-bold text-[#0f172a]">Sinh viên</Text>
            </View>
            {rows.map((row) => (
              <View
                key={row.id}
                className="h-[68px] justify-center border-t border-[#f1f5f9] bg-white px-3">
                <Text className="text-[13px] font-bold leading-[17px] text-[#0f172a]" numberOfLines={2}>
                  {row.studentName}
                </Text>
                <Text className="mt-0.5 text-[11px] text-[#64748b]">{row.studentCode}</Text>
              </View>
            ))}
          </View>

          {/* Horizontally Scrollable Score Columns */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table Header */}
              <View className="h-[54px] flex-row bg-[#dbeafe]">
                {COLUMN_META.map((col) => (
                  <View key={col.key} className="w-[74px] items-center justify-center">
                    <Text className="text-[12px] font-bold text-[#0f172a]">{col.label}</Text>
                    <Text className="text-[11px] font-semibold text-[#475569]">{col.weight}</Text>
                  </View>
                ))}
                <View className="w-[76px] items-center justify-center bg-[#bfdbfe]/70">
                  <Text className="text-[12px] font-bold text-[#0f172a]">TB</Text>
                  <Text className="text-[11px] font-semibold text-[#475569]">{live ? 'Đã công bố' : '100%'}</Text>
                </View>
              </View>

              {/* Table Body Rows */}
              {rows.map((row) => {
                const avg = computeWeightedAvg(row);
                return (
                  <View key={row.id} className="h-[68px] flex-row border-t border-[#f1f5f9]">
                    {COLUMN_META.map((col) => {
                      const val = (row[col.key] as number | null | undefined) ?? null;
                      const isLateCell = Boolean(row.late?.[col.key]);
                      const isMissing = val === null;
                      return (
                        <Pressable
                          key={col.key}
                          onPress={() => openCellEditor(row, col.key, col.label)}
                          className={`w-[74px] items-center justify-center border-r border-[#f1f5f9] ${
                            isLateCell
                              ? 'border-[1.5px] border-[#2563eb] bg-[#fef3c7]'
                              : isMissing
                                ? 'bg-[#fee2e2]'
                                : 'bg-white'
                          }`}>
                          <Text
                            className={`text-[14px] font-bold ${
                              isLateCell
                                ? 'text-[#a45309]'
                                : isMissing
                                  ? 'text-[#b91c1c]'
                                  : 'text-[#0f172a]'
                            }`}>
                            {val !== null ? formatScoreVi(val) : '—'}
                          </Text>
                          {isLateCell ? (
                            <View className="mt-0.5 flex-row items-center gap-0.5">
                              <Clock size={10} color="#a45309" />
                              <Text className="text-[10px] font-semibold text-[#a45309]">Muộn</Text>
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    })}

                    {/* Weighted Average Cell */}
                    <View
                      className={`w-[76px] items-center justify-center ${
                        avg === null ? 'bg-[#fee2e2]' : 'bg-[#dbeafe]/75'
                      }`}>
                      <Text
                        className={`text-[14px] font-bold ${
                          avg === null ? 'text-[#b91c1c]' : 'text-[#0f172a]'
                        }`}>
                        {avg !== null ? formatScoreVi(avg) : '—'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>

      {/* Fixed Bottom Export Excel CTA matching Figma F082 */}
      <View className="gap-1.5 bg-[#f8fafc] px-5 pb-5 pt-2">
        <Pressable
          onPress={() => showPreset('excel')}
          className="h-[52px] flex-row items-center justify-center gap-2 rounded-full bg-[#2563eb]">
          <Download size={18} color="#ffffff" />
          <Text className="text-[14px] font-semibold text-white">Xuất Excel · {live ? rows.length : 40} sinh viên</Text>
        </Pressable>
        <Text className="text-center text-[12px] text-[#475569]">
          Gồm điểm, trọng số, trạng thái nộp và TB.
        </Text>
      </View>

      {/* Cell Edit BottomSheet */}
      <BottomSheet
        visible={editingCell !== null}
        title={
          editingCell
            ? `Sửa điểm ${editingCell.colLabel} · ${editingCell.studentName}`
            : 'Sửa điểm'
        }
        onClose={() => setEditingCell(null)}>
        <View className="gap-3 pb-2">
          <Text className="text-[13px] text-[#475569]">
            Nhập điểm theo thang 10 (để trống nếu chưa có điểm).
          </Text>
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3.5">
            <TextInput
              value={cellInput}
              onChangeText={setCellInput}
              placeholder="Ví dụ: 8,5"
              keyboardType="decimal-pad"
              className="text-[16px] font-bold text-[#0f172a]"
            />
          </View>
          <Pressable
            onPress={handleSaveCell}
            className="h-[48px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Lưu điểm</Text>
          </Pressable>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
