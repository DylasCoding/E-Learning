import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useQuizDraftStore } from '@/features/live/quiz';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');
const ATTEMPT_OPTIONS = ['1 lần', '2 lần', '3 lần', 'Không giới hạn'] as const;

/**
 * F072 — Thiết lập bài kiểm tra (Bước 1/3)
 */
export default function QuizSetupScreen() {
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [title, setTitle] = useState('Kiểm tra · Tư duy thiết kế');
  const [durationMinutes, setDurationMinutes] = useState('25');
  const [attempts, setAttempts] = useState<(typeof ATTEMPT_OPTIONS)[number]>('1 lần');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleAnswers, setShuffleAnswers] = useState(true);
  const [scoreVisibility, setScoreVisibility] = useState<'manual' | 'immediate'>('manual');
  const [attemptsSheetOpen, setAttemptsSheetOpen] = useState(false);

  const handleContinue = () => {
    if (!title.trim() || !durationMinutes.trim()) {
      showPreset('required');
      return;
    }
    const tries = attempts === 'Không giới hạn' ? 10 : Number.parseInt(attempts, 10) || 1;
    const minutes = Math.min(240, Math.max(1, Number.parseInt(durationMinutes, 10) || 30));
    useQuizDraftStore.getState().setSetup(title.trim(), minutes, tries);
    useQuizDraftStore.getState().setQuestions([]);
    router.push({
      pathname: ROUTES.LECTURER_ASSIGNMENTS.QUIZ_QUESTIONS,
      params: { title: title.trim(), duration: durationMinutes.trim() },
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
          Thiết lập kiểm tra
        </Text>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 150, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            Kiểm tra đúng mục tiêu.
          </Text>
          <Text className="text-[13px] text-[#475569]">Thiết kế UI/UX căn bản · Chương 2</Text>
        </View>

        {/* Tên bài kiểm tra * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Tên bài kiểm tra *</Text>
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Nhập tên bài kiểm tra"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Thời gian làm (phút) * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Thời gian làm (phút) *</Text>
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <TextInput
              value={durationMinutes}
              onChangeText={setDurationMinutes}
              keyboardType="number-pad"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Số lần được làm */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Số lần được làm</Text>
          <Pressable
            onPress={() => setAttemptsSheetOpen(true)}
            className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <Text className="text-[14px] text-[#0f172a]">{attempts}</Text>
            <ChevronDown size={18} color={NetHocColors.primary} />
          </Pressable>
        </View>

        {/* Cấu hình câu hỏi card */}
        <View className="gap-3.5 rounded-[20px] bg-white p-4">
          <Text className="text-[16px] font-bold text-[#0f172a]">Cấu hình câu hỏi</Text>

          <View className="flex-row items-center gap-3">
            <Switch
              value={shuffleQuestions}
              onValueChange={setShuffleQuestions}
              trackColor={{ false: '#cbd5e1', true: NetHocColors.primary }}
              thumbColor="#ffffff"
            />
            <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">
              Trộn thứ tự câu hỏi
            </Text>
          </View>

          <View className="flex-row items-center gap-3">
            <Switch
              value={shuffleAnswers}
              onValueChange={setShuffleAnswers}
              trackColor={{ false: '#cbd5e1', true: NetHocColors.primary }}
              thumbColor="#ffffff"
            />
            <Text className="flex-1 text-[14px] font-medium text-[#0f172a]">
              Trộn thứ tự đáp án
            </Text>
          </View>
        </View>

        {/* Khi nào sinh viên thấy điểm? */}
        <View className="gap-2.5">
          <Text className="text-[14px] font-bold text-[#0f172a]">
            Khi nào sinh viên thấy điểm?
          </Text>
          <View className="flex-row gap-2.5">
            {(
              [
                { key: 'manual', label: 'Khi giảng viên công bố' },
                { key: 'immediate', label: 'Ngay sau khi nộp' },
              ] as const
            ).map((opt) => {
              const active = scoreVisibility === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setScoreVisibility(opt.key)}
                  className={`flex-1 rounded-[12px] border p-3 ${
                    active ? 'border-[#2563eb] bg-[#dbeafe]' : 'border-[#e2e8f0] bg-white'
                  }`}>
                  <Text
                    className={`text-center text-[13px] font-semibold ${
                      active ? 'text-[#2563eb]' : 'text-[#475569]'
                    }`}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Soft-blue info banner matching Figma F072 */}
        <View className="gap-1 rounded-[16px] bg-[#dbeafe] p-4">
          <Text className="text-[14px] font-bold text-[#0f172a]">
            Chấm tự động ≠ công bố điểm
          </Text>
          <Text className="text-[13px] leading-[19px] text-[#475569]">
            Điểm được lưu sau khi nộp. Sinh viên chỉ xem được kết quả khi bạn chọn Công bố điểm ở
            màn kết quả cả lớp.
          </Text>
        </View>

        <Text className="text-[12px] text-[#475569]">
          Bước 1/3 · Thiết lập → Câu hỏi → Giao bài
        </Text>
      </ScrollView>

      {/* Fixed Bottom Buttons */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={() => {
            showToast('Đã lưu bản nháp bài kiểm tra', 'success');
            router.replace(ROUTES.LECTURER_ASSIGNMENTS.LIST);
          }}
          className="h-[48px] items-center justify-center rounded-full border border-[#2563eb] bg-white">
          <Text className="text-[14px] font-semibold text-[#2563eb]">Lưu nháp</Text>
        </Pressable>
        <Pressable
          onPress={handleContinue}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">Tiếp tục · Soạn câu hỏi</Text>
        </Pressable>
      </View>

      <BottomSheet
        visible={attemptsSheetOpen}
        title="Số lần được làm"
        onClose={() => setAttemptsSheetOpen(false)}>
        <View className="gap-2 pb-2">
          {ATTEMPT_OPTIONS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => {
                setAttempts(opt);
                setAttemptsSheetOpen(false);
              }}
              className={`rounded-[12px] border p-3.5 ${
                attempts === opt ? 'border-[#2563eb] bg-[#dbeafe]' : 'border-[#e2e8f0] bg-white'
              }`}>
              <Text
                className={`text-[14px] font-semibold ${
                  attempts === opt ? 'text-[#2563eb]' : 'text-[#0f172a]'
                }`}>
                {opt}
              </Text>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
