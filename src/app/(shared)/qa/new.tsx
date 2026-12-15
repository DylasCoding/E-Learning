import { Discussion } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, MoreVertical } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F090-N — Đặt câu hỏi mới khớp Figma 759:22855
 */
export default function AskQuestionScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Discussion />;
}
function DemoScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const addQaQuestion = useMockDbStore((s) => s.addQaQuestion);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) {
      showPreset('required', 'Vui lòng nhập tiêu đề và nội dung câu hỏi');
      return;
    }

    const name = user?.fullName ?? 'Nguyễn Minh Anh';
    const initials = name
      .split(/\s+/)
      .slice(-2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();

    addQaQuestion({
      lessonTitle: 'Bài 02 · Thiết kế Component & Variants',
      classLabel: 'UX01 – Thiết kế giao diện UX01',
      authorName: name,
      initials,
      title: title.trim(),
      content: content.trim(),
    });

    showToast('Đã gửi câu hỏi vào Hỏi đáp bài học', 'success');
    router.back();
  };

  return (
    <View className="flex-1 bg-[#f8fafc]">
      <StatusBar style="light" />
      {/* Blue Header matching Figma F090-N */}
      <View
        className="bg-[#2563eb] pb-3"
        style={{ paddingTop: Math.max(insets.top, 10) }}>
        <View className="flex-row items-center gap-3 px-4 pt-1">
          <Pressable
            onPress={() => router.back()}
            className="h-[40px] w-[40px] items-center justify-center">
            <ChevronLeft size={24} color="#ffffff" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-[16px] font-bold text-white">Đặt câu hỏi mới</Text>
            <Text className="text-[12px] text-white/85">
              Bài 02 · Thiết kế Component & Variants
            </Text>
          </View>
          <View className="h-[40px] w-[40px] items-center justify-center">
            <MoreVertical size={20} color="#ffffff" />
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <Text className="text-[14px] leading-[20px] text-[#475569]">
          Mô tả rõ câu hỏi để giảng viên và bạn bè có thể hỗ trợ tốt nhất.
        </Text>

        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Tiêu đề câu hỏi</Text>
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ví dụ: Khi nào nên dùng Auto Layout thay vì Constraints?"
              placeholderTextColor="#94a3b8"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Nội dung chi tiết</Text>
          <View className="min-h-[136px] rounded-[12px] border border-[#e2e8f0] bg-white p-3.5">
            <TextInput
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              placeholder="Mô tả chi tiết phần bài giảng hoặc ví dụ bạn đang gặp vướng mắc..."
              placeholderTextColor="#94a3b8"
              className="min-h-[108px] text-[14px] leading-[21px] text-[#0f172a]"
            />
          </View>
        </View>

        <Pressable
          onPress={handleSubmit}
          className="mt-2 h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">Gửi câu hỏi</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
