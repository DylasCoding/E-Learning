import { WorkForm } from '@/features/assignments';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CloudUpload, Paperclip, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

/**
 * F071 — Tạo bài tập tự luận (Nháp · Đã lưu lúc 09:40 & Lỗi · Thiếu trường bắt buộc)
 */
export default function CreateEssayAssignmentScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <WorkForm />;
}
function DemoScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const isQuick = mode === 'quick';
  const [title, setTitle] = useState(
    isQuick ? 'Câu hỏi nhanh: 3 yếu tố tạo nên Persona tốt?' : 'Phác thảo chân dung người dùng'
  );
  const [instructions, setInstructions] = useState(
    isQuick
      ? 'Trả lời ngắn gọn trong 3–5 dòng dựa trên ví dụ thảo luận tại lớp.'
      : 'Phỏng vấn 3 người dùng của ứng dụng học tập. Xây dựng một persona gồm mục tiêu, khó khăn và nhu cầu. Nộp PDF 2–3 trang, kèm bằng chứng phỏng vấn.'
  );
  const [attachment, setAttachment] = useState<string | null>('Persona_template.pdf');
  const [errors, setErrors] = useState<{ title?: string; instructions?: string }>({});

  const hasError = Boolean(errors.title || errors.instructions);

  const handleSaveDraft = () => {
    showToast('Đã lưu bản nháp bài tự luận lúc 09:40', 'success');
    router.replace(ROUTES.LECTURER_ASSIGNMENTS.LIST);
  };

  const handleContinue = () => {
    const next: { title?: string; instructions?: string } = {};
    if (!title.trim()) next.title = 'Vui lòng nhập tiêu đề bài tập.';
    if (!instructions.trim()) next.instructions = 'Vui lòng nhập hướng dẫn làm bài.';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      showPreset('required');
      return;
    }

    router.push({
      pathname: ROUTES.LECTURER_ASSIGNMENTS.ASSIGN,
      params: {
        title: title.trim(),
        type: 'essay',
        meta: 'Thiết kế UI/UX căn bản · Tự luận · 10 điểm',
      },
    });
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
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          {isQuick ? 'Tạo câu hỏi nhanh' : 'Tạo bài tự luận'}
        </Text>
        <Pressable
          onPress={() => {
            setTitle('');
            setInstructions('');
            setErrors({
              title: 'Vui lòng nhập tiêu đề bài tập.',
              instructions: 'Vui lòng nhập hướng dẫn làm bài.',
            });
            showPreset('required');
          }}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 150, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            Một đề bài rõ ràng.
          </Text>
          <Text className="text-[13px] text-[#475569]">
            Thiết kế UI/UX căn bản · Mẫu bài trước khi giao
          </Text>
        </View>

        {/* Draft Badge */}
        <View className="self-start rounded-full bg-[#dbeafe] px-3 py-1">
          <Text className="text-[12px] font-semibold text-[#2563eb]">
            Nháp · Chưa giao cho sinh viên
          </Text>
        </View>

        {/* Error Banner matching F071 Error frame */}
        {hasError ? (
          <View className="flex-row items-center gap-2.5 rounded-[12px] bg-[#fee2e2] px-3.5 py-3">
            <Text className="text-[16px] font-bold text-[#b91c1c]">!</Text>
            <Text className="flex-1 text-[13px] font-semibold text-[#b91c1c]">
              Vui lòng điền đủ tiêu đề và hướng dẫn trước khi chọn lớp giao bài.
            </Text>
          </View>
        ) : null}

        {/* Tiêu đề * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Tiêu đề *</Text>
          <View
            className={`h-[48px] justify-center rounded-[12px] border bg-white px-3.5 ${
              errors.title ? 'border-[#b91c1c]' : 'border-[#e2e8f0]'
            }`}>
            <TextInput
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="Ví dụ: Phác thảo chân dung người dùng"
              placeholderTextColor="#94a3b8"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
          {errors.title ? <Text className="text-[12px] text-[#b91c1c]">{errors.title}</Text> : null}
        </View>

        {/* Hướng dẫn * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Hướng dẫn *</Text>
          <View
            className={`min-h-[136px] rounded-[12px] border bg-white p-3.5 ${
              errors.instructions ? 'border-[#b91c1c]' : 'border-[#e2e8f0]'
            }`}>
            <TextInput
              value={instructions}
              onChangeText={(t) => {
                setInstructions(t);
                if (errors.instructions) setErrors((prev) => ({ ...prev, instructions: undefined }));
              }}
              multiline
              textAlignVertical="top"
              placeholder="Mô tả yêu cầu bài làm, định dạng nộp và tiêu chí chấm…"
              placeholderTextColor="#94a3b8"
              className="min-h-[108px] text-[14px] leading-[21px] text-[#0f172a]"
            />
          </View>
          {errors.instructions ? (
            <Text className="text-[12px] text-[#b91c1c]">{errors.instructions}</Text>
          ) : null}
        </View>

        {/* Đính kèm tài liệu */}
        <Pressable
          onPress={() => {
            setAttachment('Persona_template.pdf');
            showToast('Đã đính kèm Persona_template.pdf', 'info');
          }}
          className="min-h-[116px] items-center justify-center gap-1.5 rounded-[16px] bg-[#dbeafe] p-4">
          <CloudUpload size={24} color="#94a3b8" />
          <Text className="text-[14px] font-bold text-[#2563eb]">Đính kèm tài liệu</Text>
          <Text className="text-[12px] text-[#475569]">PDF, DOCX, JPG · Tối đa 20 MB</Text>
        </Pressable>

        {/* Attached File Pill */}
        {attachment ? (
          <View className="flex-row items-center gap-2.5 rounded-[14px] bg-white px-4 py-3.5">
            <Paperclip size={18} color="#64748b" />
            <Text className="flex-1 text-[14px] font-bold text-[#0f172a]">{attachment}</Text>
            <Pressable onPress={() => setAttachment(null)} hitSlop={8}>
              <X size={18} color="#94a3b8" />
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      {/* Fixed Bottom 2 Stacked Pill Buttons matching Figma F071 */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={handleSaveDraft}
          className="h-[48px] items-center justify-center rounded-full border border-[#2563eb] bg-white">
          <Text className="text-[14px] font-semibold text-[#2563eb]">Lưu nháp</Text>
        </Pressable>
        <Pressable
          onPress={handleContinue}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">Tiếp tục · Chọn lớp</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
