import { WorkList } from '@/features/assignments';
import { APP_CONFIG } from '@/constants/config';
import { submissionOwner , formatScoreVi } from '@/features/lecturer/phase7MockData';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Check, CheckCircle2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const GRADED_BATCH = [
  { id: 'sub-ma', name: 'Nguyễn Minh Anh', score: 8.0 },
  { id: 'sub-mp', name: 'Trần Mai Phương', score: 8.5 },
  { id: 'sub-bn', name: 'Ngô Bảo Ngọc', score: 7.5 },
  { id: 'sub-da', name: 'Lê Đức Anh', score: 7.0 },
];

const QUICK_COMMENTS = [
  'Phân tích nhu cầu rõ ràng',
  'Cần thêm minh chứng nghiên cứu',
  'Trình bày mạch lạc',
  'Xem chú thích trên bài',
];

/**
 * F079 (Nhận xét & trả bài: Một sinh viên / Trả nhiều bài) + F079-S (Đã trả bài thành công)
 */
export default function ReturnSubmissionsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <WorkList />;
}
function DemoScreen() {
  const gradeAssignment = useMockDbStore((s) => s.gradeAssignment);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [modeTab, setModeTab] = useState<'single' | 'multi'>('multi');
  const [selectedIds, setSelectedIds] = useState<string[]>(['sub-ma', 'sub-mp', 'sub-bn']);
  const [feedback, setFeedback] = useState(
    'Persona thể hiện đúng bối cảnh và nhu cầu. Lần tới, hãy bổ sung dẫn chứng phỏng vấn cho từng pain point và ghi rõ nguồn dữ liệu.'
  );
  const [returnedSuccess, setReturnedSuccess] = useState<'returned' | 'redo' | null>(null);

  const allSelected = selectedIds.length === GRADED_BATCH.length;

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : GRADED_BATCH.map((g) => g.id));
  };

  const appendTemplate = (snippet: string) => {
    setFeedback((prev) => (prev.trim() ? `${prev.trim()}. ${snippet}.` : `${snippet}.`));
  };

  const handleSubmitAction = (action: 'returned' | 'redo') => {
    const count = modeTab === 'single' ? 1 : selectedIds.length;
    if (count === 0) {
      showPreset('required', 'Vui lòng chọn ít nhất 1 bài đã chấm');
      return;
    }
    for (const item of modeTab === 'single' ? GRADED_BATCH.slice(0, 1) : GRADED_BATCH.filter(g => selectedIds.includes(g.id))) {
      const target = submissionOwner(item.id);
      gradeAssignment(target.assignmentId, item.score, feedback.trim(), action === 'redo' ? 'returned' : 'graded', target.studentId);
    }
    showToast(
      action === 'redo'
        ? `Đã gửi yêu cầu làm lại tới ${count} sinh viên`
        : `Đã trả ${count} bài kèm điểm & nhận xét`,
      'success'
    );
    setReturnedSuccess(action);
  };

  // F079-S: Đã trả bài thành công matching Figma 759:21401
  if (returnedSuccess) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
        <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
          <Pressable
            onPress={() => router.replace(ROUTES.LECTURER_TABS.GRADING)}
            className="h-[44px] w-[44px] items-start justify-center">
            <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
          </Pressable>
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
            Nhận xét & trả bài
          </Text>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 150, gap: 16 }}
          showsVerticalScrollIndicator={false}>
          <View className="h-[68px] w-[68px] items-center justify-center rounded-full bg-[#dbeafe]">
            <CheckCircle2 size={32} color={NetHocColors.primary} />
          </View>

          <View className="gap-1.5">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-[#0f172a]">
              {returnedSuccess === 'redo'
                ? 'Đã gửi yêu cầu làm lại'
                : 'Đã trả bài thành công'}
            </Text>
            <Text className="text-[14px] leading-[20px] text-[#475569]">
              Điểm và nhận xét đã được trả. Sinh viên có thể xem kết quả, rubric và chú thích của
              bài làm.
            </Text>
          </View>

          <View className="gap-2 rounded-[20px] bg-[#dbeafe] p-4">
            <Text className="text-[12px] font-bold text-[#2563eb]">
              {returnedSuccess === 'redo' ? 'Yêu cầu làm lại' : 'Đã trả'}
            </Text>
            <Text className="text-[17px] font-bold text-[#0f172a]">
              Phác thảo chân dung người dùng
            </Text>
            <Text className="text-[13px] text-[#475569]">Thiết kế UI/UX căn bản · UX01</Text>
          </View>

          <View className="gap-2 rounded-[20px] bg-white p-4">
            <Text className="text-[16px] font-bold text-[#0f172a]">Nhận xét đã gửi</Text>
            <Text className="text-[14px] leading-[21px] text-[#475569]">{feedback}</Text>
          </View>

          <View className="gap-1 rounded-[16px] bg-[#dbeafe] p-4">
            <Text className="text-[14px] font-bold text-[#0f172a]">
              Chỉ trả các bài đã chọn
            </Text>
            <Text className="text-[13px] leading-[19px] text-[#475569]">
              Những bài chưa được chọn vẫn giữ trạng thái Chưa trả trong hàng đợi.
            </Text>
          </View>
        </ScrollView>

        <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
          <Pressable
            onPress={() => router.replace(ROUTES.LECTURER_TABS.GRADING)}
            className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Về hàng đợi chấm bài</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.replace({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADEBOOK,
                params: { id: 'cls-ux01' },
              })
            }
            className="h-[52px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
            <Text className="text-[14px] font-semibold text-[#2563eb]">Mở sổ điểm lớp</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const activeCount = modeTab === 'single' ? 1 : selectedIds.length;

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Nhận xét & trả bài</Text>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 155, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            Phản hồi để tiến bộ.
          </Text>
          <Text className="text-[13px] text-[#475569]">
            Phác thảo chân dung người dùng · UX01
          </Text>
        </View>

        {/* 2 Underline Tabs */}
        <View className="flex-row border-b border-[#e2e8f0]">
          {(
            [
              { key: 'single', label: 'Một sinh viên' },
              { key: 'multi', label: 'Trả nhiều bài' },
            ] as const
          ).map((t) => {
            const active = modeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setModeTab(t.key)}
                className="relative h-[44px] flex-1 items-center justify-center">
                <Text
                  className={`text-[14px] ${
                    active ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
                  }`}>
                  {t.label}
                </Text>
                {active ? (
                  <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* Banner */}
        <View className="gap-1 rounded-[18px] bg-[#dbeafe] p-4">
          <Text className="text-[15px] font-bold text-[#0f172a]">21 bài đã chấm, chưa trả</Text>
          <Text className="text-[13px] leading-[19px] text-[#475569]">
            Bao gồm bài Minh Anh vừa lưu. Chỉ bài đã lưu điểm mới có thể trả; 11 bài còn chờ chấm
            không nằm trong danh sách.
          </Text>
        </View>

        {/* Selection Card */}
        {modeTab === 'multi' ? (
          <View className="gap-3.5 rounded-[20px] bg-white p-4">
            <Text className="text-[16px] font-bold text-[#0f172a]">
              Đã chọn {selectedIds.length}/21 bài
            </Text>

            <Pressable onPress={toggleAll} className="flex-row items-center gap-3 py-1">
              <View
                className={`h-[22px] w-[22px] items-center justify-center rounded-[6px] border ${
                  allSelected ? 'border-[#2563eb] bg-[#2563eb]' : 'border-[#64748b] bg-white'
                }`}>
                {allSelected ? <Check size={14} color="#ffffff" /> : null}
              </View>
              <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">
                Chọn tất cả 21 bài đã chấm
              </Text>
            </Pressable>

            {GRADED_BATCH.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => toggleItem(item.id)}
                  className="flex-row items-center gap-3 py-1">
                  <View
                    className={`h-[22px] w-[22px] items-center justify-center rounded-[6px] border ${
                      checked ? 'border-[#2563eb] bg-white' : 'border-[#64748b] bg-white'
                    }`}>
                    {checked ? <Check size={14} color={NetHocColors.primary} /> : null}
                  </View>
                  <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">{item.name}</Text>
                  <View className="rounded-full bg-[#dbeafe] px-3 py-1">
                    <Text className="text-[12px] font-bold text-[#2563eb]">
                      {formatScoreVi(item.score)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View className="flex-row items-center justify-between rounded-[20px] bg-white p-4">
            <View>
              <Text className="text-[15px] font-bold text-[#0f172a]">Nguyễn Minh Anh</Text>
              <Text className="text-[12px] text-[#475569]">SV26001 · Đã lưu điểm</Text>
            </View>
            <View className="rounded-full bg-[#dbeafe] px-3.5 py-1.5">
              <Text className="text-[14px] font-bold text-[#2563eb]">8,0 / 10</Text>
            </View>
          </View>
        )}

        {/* Feedback Composer + Quick Templates */}
        <View className="gap-2">
          <Text className="text-[14px] font-bold text-[#0f172a]">
            Nhận xét mẫu · Chạm để thêm
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {QUICK_COMMENTS.map((snippet) => (
              <Pressable
                key={snippet}
                onPress={() => appendTemplate(snippet)}
                className="rounded-full border border-[#cbd5e1] bg-white px-3 py-1.5">
                <Text className="text-[12px] font-semibold text-[#2563eb]">+ {snippet}</Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-1 min-h-[112px] rounded-[14px] border border-[#e2e8f0] bg-white p-3.5">
            <TextInput
              value={feedback}
              onChangeText={setFeedback}
              multiline
              textAlignVertical="top"
              placeholder="Nhập nhận xét gửi tới sinh viên…"
              placeholderTextColor="#94a3b8"
              className="min-h-[84px] text-[14px] leading-[20px] text-[#0f172a]"
            />
          </View>
        </View>

        <View className="gap-1 rounded-[16px] bg-[#dbeafe] p-4">
          <Text className="text-[14px] font-bold text-[#0f172a]">Cần sinh viên chỉnh sửa?</Text>
          <Text className="text-[13px] leading-[19px] text-[#475569]">
            Yêu cầu làm lại sẽ mở lượt nộp mới và giữ lịch sử bài cũ. Ghi rõ yêu cầu chỉnh sửa
            trong nhận xét.
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Bottom 2 Pill CTAs */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={() => handleSubmitAction('returned')}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">
            Trả {activeCount} bài đã chọn
          </Text>
        </Pressable>
        <Pressable
          onPress={() => handleSubmitAction('redo')}
          className="h-[48px] items-center justify-center rounded-full border border-[#2563eb] bg-white">
          <Text className="text-[14px] font-semibold text-[#2563eb]">
            Yêu cầu {activeCount} sinh viên làm lại
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
