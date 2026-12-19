import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, ChevronDown, HelpCircle } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { useQuestionBank, useQuizDraftStore } from '@/features/live/quiz';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const COURSES = [
  { id: 'ux', label: 'Thiết kế UI/UX căn bản', empty: false },
  { id: 'empty-course', label: 'Lập trình hướng đối tượng (Chưa có câu hỏi)', empty: true },
] as const;

const DIFFICULTIES = ['Mọi độ khó', 'Cơ bản', 'Trung bình', 'Vận dụng'] as const;

/**
 * F074 — Ngân hàng câu hỏi (Mặc định · Rỗng · Đã chọn N câu hỏi)
 */
export default function QuestionBankScreen() {
  const { quizTitle } = useLocalSearchParams<{ quizTitle?: string }>();
  const showToast = useToastStore((s) => s.show);

  const [courseId, setCourseId] = useState<'ux' | 'empty-course'>('ux');
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('Mọi độ khó');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sheetOpen, setSheetOpen] = useState<'course' | 'difficulty' | null>(null);

  const currentCourse = COURSES.find((c) => c.id === courseId) ?? COURSES[0];

  const { data: INITIAL_QUESTION_BANK } = useQuestionBank();
  const visibleQuestions = useMemo(() => {
    if (currentCourse.empty) return [];
    return INITIAL_QUESTION_BANK.filter((q) => {
      if (difficulty !== 'Mọi độ khó' && q.difficulty !== difficulty) return false;
      return true;
    });
  }, [currentCourse.empty, difficulty, INITIAL_QUESTION_BANK]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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
          Ngân hàng câu hỏi
        </Text>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            Dùng lại câu hỏi hay.
          </Text>
          <Text className="text-[13px] text-[#475569]">24 câu đã lưu · Tư duy thiết kế</Text>
        </View>

        {/* Học phần selector (switches default <-> empty per Figma prototype) */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Học phần</Text>
          <Pressable
            onPress={() => setSheetOpen('course')}
            className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <Text className="flex-1 text-[14px] text-[#0f172a]" numberOfLines={1}>
              {currentCourse.label}
            </Text>
            <ChevronDown size={18} color={NetHocColors.primary} />
          </Pressable>
        </View>

        {/* Filter Chips */}
        <View className="flex-row gap-2">
          <View className="h-[36px] flex-row items-center gap-1.5 rounded-full bg-[#dbeafe] px-3.5">
            <Text className="text-[13px] font-semibold text-[#2563eb]">Chương 2</Text>
            <ChevronDown size={14} color={NetHocColors.primary} />
          </View>
          <Pressable
            onPress={() => setSheetOpen('difficulty')}
            className={`h-[36px] flex-row items-center gap-1.5 rounded-full border px-3.5 ${
              difficulty !== 'Mọi độ khó'
                ? 'border-[#2563eb] bg-[#dbeafe]'
                : 'border-[#e2e8f0] bg-white'
            }`}>
            <Text
              className={`text-[13px] font-medium ${
                difficulty !== 'Mọi độ khó' ? 'text-[#2563eb]' : 'text-[#475569]'
              }`}>
              {difficulty}
            </Text>
            <ChevronDown size={14} color="#64748b" />
          </Pressable>
        </View>

        {visibleQuestions.length === 0 ? (
          /* F074 Empty State */
          <View className="mt-4 items-center gap-3 rounded-[20px] bg-white p-6">
            <View className="h-[48px] w-[48px] items-center justify-center rounded-[14px] bg-[#dbeafe]">
              <HelpCircle size={24} color={NetHocColors.primary} />
            </View>
            <Text className="text-center text-[18px] font-bold text-[#0f172a]">
              Chưa có câu hỏi trong học phần này
            </Text>
            <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
              Soạn câu hỏi mới và lưu vào ngân hàng để tái sử dụng cho nhiều đề kiểm tra sau này.
            </Text>
          </View>
        ) : (
          <>
            <Text className="text-[14px] font-bold text-[#2563eb]">
              {selectedIds.length > 0
                ? `Đã chọn ${selectedIds.length} câu hỏi · Sẵn sàng thêm vào đề`
                : `${visibleQuestions.length} câu phù hợp · Chọn nhiều để thêm`}
            </Text>

            <View className="gap-3">
              {visibleQuestions.map((q) => {
                const checked = selectedIds.includes(q.id);
                const typeLabel =
                  q.type === 'single'
                    ? '1 đáp án'
                    : q.type === 'multi'
                      ? 'Nhiều đáp án'
                      : 'Tự luận ngắn';
                return (
                  <Pressable
                    key={q.id}
                    onPress={() => toggleSelect(q.id)}
                    className={`gap-3 rounded-[20px] border p-4 ${
                      checked ? 'border-[#2563eb] bg-[#dbeafe]/50' : 'border-transparent bg-white'
                    }`}>
                    <View className="flex-row items-start gap-3">
                      <View
                        className={`mt-0.5 h-[22px] w-[22px] items-center justify-center rounded-[6px] border ${
                          checked
                            ? 'border-[#2563eb] bg-[#2563eb]'
                            : 'border-[#64748b] bg-white'
                        }`}>
                        {checked ? <Check size={14} color="#ffffff" /> : null}
                      </View>
                      <Text className="flex-1 text-[15px] font-bold leading-[22px] text-[#0f172a]">
                        {q.title}
                      </Text>
                    </View>

                    <Text className="text-[13px] text-[#475569]">
                      {typeLabel} · {String(q.points).replace('.', ',')} điểm
                    </Text>

                    <View className="flex-row gap-2">
                      <View className="rounded-full bg-[#f1f5f9] px-3 py-1">
                        <Text className="text-[12px] font-semibold text-[#475569]">
                          {q.chapter}
                        </Text>
                      </View>
                      <View className="rounded-full bg-[#dbeafe] px-3 py-1">
                        <Text className="text-[12px] font-semibold text-[#2563eb]">
                          {q.difficulty}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {/* Fixed Bottom Action */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-3">
        {selectedIds.length > 0 ? (
          <Pressable
            onPress={() => {
              showToast(`Đã thêm ${selectedIds.length} câu hỏi vào đề kiểm tra`, 'success');
              if (!APP_CONFIG.useMockApi) {
                const picked = INITIAL_QUESTION_BANK.filter((q) => selectedIds.includes(q.id));
                useQuizDraftStore
                  .getState()
                  .addQuestions(picked.map((q) => ({ ...q, id: `bank-${q.id}-${Date.now()}` })));
              }
              router.replace({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.QUIZ_QUESTIONS,
                params: { title: quizTitle || 'Kiểm tra · Tư duy thiết kế', addedCount: String(selectedIds.length) },
              });
            }}
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">
              Thêm {selectedIds.length} câu hỏi vào đề
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.back()}
            className="h-[52px] items-center justify-center rounded-full border border-[#2563eb] bg-white">
            <Text className="text-[14px] font-semibold text-[#2563eb]">+ Lưu câu hỏi mới</Text>
          </Pressable>
        )}
      </View>

      <BottomSheet
        visible={sheetOpen !== null}
        title={sheetOpen === 'course' ? 'Chọn học phần' : 'Chọn độ khó'}
        onClose={() => setSheetOpen(null)}>
        <View className="gap-2 pb-2">
          {sheetOpen === 'course'
            ? COURSES.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    setCourseId(c.id);
                    setSelectedIds([]);
                    setSheetOpen(null);
                  }}
                  className={`rounded-[12px] border p-3.5 ${
                    courseId === c.id ? 'border-[#2563eb] bg-[#dbeafe]' : 'border-[#e2e8f0] bg-white'
                  }`}>
                  <Text
                    className={`text-[14px] font-semibold ${
                      courseId === c.id ? 'text-[#2563eb]' : 'text-[#0f172a]'
                    }`}>
                    {c.label}
                  </Text>
                </Pressable>
              ))
            : DIFFICULTIES.map((d) => (
                <Pressable
                  key={d}
                  onPress={() => {
                    setDifficulty(d);
                    setSheetOpen(null);
                  }}
                  className={`rounded-[12px] border p-3.5 ${
                    difficulty === d ? 'border-[#2563eb] bg-[#dbeafe]' : 'border-[#e2e8f0] bg-white'
                  }`}>
                  <Text
                    className={`text-[14px] font-semibold ${
                      difficulty === d ? 'text-[#2563eb]' : 'text-[#0f172a]'
                    }`}>
                    {d}
                  </Text>
                </Pressable>
              ))}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
