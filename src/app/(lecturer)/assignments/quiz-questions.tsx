import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Pencil } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { blankQuestion, useQuizDraftStore } from '@/features/live/quiz';
import {
  INITIAL_QUIZ_QUESTIONS,
  type QuizQuestionItem,
} from '@/features/lecturer/phase7MockData';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const QUESTION_TYPES = [
  { key: 'single', label: '1 đáp án' },
  { key: 'multi', label: 'Nhiều đáp án' },
  { key: 'fill', label: 'Điền từ' },
  { key: 'short', label: 'Tự luận ngắn' },
] as const;

/**
 * F073 — Soạn câu hỏi (Đang sửa · Câu 4 + TOAST saveq)
 */
export default function QuizQuestionsEditorScreen() {
  const { title, addedCount } = useLocalSearchParams<{ title?: string; addedCount?: string }>();
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const quizTitle = title || 'Kiểm tra · Tư duy thiết kế';
  const extraFromBank = Number(addedCount || '0');

  const live = !APP_CONFIG.useMockApi;
  // Live mode starts from the draft (bank picks included) or one blank question.
  const [questions, setQuestions] = useState<QuizQuestionItem[]>(() => {
    if (!live) return INITIAL_QUIZ_QUESTIONS;
    const draft = useQuizDraftStore.getState().questions;
    return draft.length ? draft : [blankQuestion(1)];
  });
  const [editingId, setEditingId] = useState<string>(live ? questions[0].id : 'q-4');
  const [showAll, setShowAll] = useState(false);

  const activeQuestion = questions.find((q) => q.id === editingId) ?? questions[0];
  const [qType, setQType] = useState<QuizQuestionItem['type']>(activeQuestion.type);
  const [prompt, setPrompt] = useState(activeQuestion.prompt);
  const [options, setOptions] = useState(activeQuestion.options);
  const [pointsText, setPointsText] = useState(String(activeQuestion.points).replace('.', ','));

  const selectQuestion = (item: QuizQuestionItem) => {
    setEditingId(item.id);
    setQType(item.type);
    setPrompt(item.prompt);
    setOptions(item.options);
    setPointsText(String(item.points).replace('.', ','));
  };

  const handleToggleCorrect = (key: string) => {
    setOptions((prev) =>
      prev.map((opt) => {
        if (qType === 'single') {
          return { ...opt, correct: opt.key === key };
        }
        return opt.key === key ? { ...opt, correct: !opt.correct } : opt;
      })
    );
  };

  const handleAddOption = () => {
    const nextLetter = String.fromCharCode(65 + options.length);
    if (options.length >= 6) return;
    setOptions((prev) => [
      ...prev,
      { key: nextLetter, text: `Đáp án ${nextLetter}`, correct: false },
    ]);
  };

  const handleAddNewQuestion = () => {
    const nextOrder = questions.length + 1;
    const newQ: QuizQuestionItem = {
      id: `q-${Date.now()}`,
      order: nextOrder,
      title: `Câu hỏi mới ${nextOrder}`,
      prompt: 'Nhập nội dung câu hỏi mới…',
      type: 'single',
      points: 0.5,
      chapter: 'Chương 2',
      difficulty: 'Trung bình',
      options: [
        { key: 'A', text: 'Đáp án A', correct: true },
        { key: 'B', text: 'Đáp án B', correct: false },
      ],
    };
    setQuestions((prev) => [...prev, newQ]);
    selectQuestion(newQ);
    showToast(`Đã thêm câu ${nextOrder}`, 'info');
  };

  const handleSaveQuestion = () => {
    const parsedPoints = Number(pointsText.replace(',', '.')) || 0.5;
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === activeQuestion.id
          ? {
              ...q,
              type: qType,
              prompt: prompt.trim() || q.prompt,
              options,
              points: parsedPoints,
            }
          : q
      )
    );
    showPreset('saveq', `Đã lưu câu hỏi ${activeQuestion.order}`);
  };

  const totalQuestionsDisplay = live
    ? questions.length
    : 20 + Math.max(0, questions.length - 4) + extraFromBank;

  // Applies the open editor to the list and hands the quiz to the assignment screen.
  const continueToAssign = () => {
    const parsedPoints = Number(pointsText.replace(',', '.')) || 1;
    const finalQuestions = questions.map((q) =>
      q.id === activeQuestion.id ? { ...q, type: qType, prompt: prompt.trim() || q.prompt, options, points: parsedPoints } : q
    );
    if (live) {
      const invalid = finalQuestions.find((q) => !q.options.some((o) => o.correct));
      if (invalid) {
        showPreset('required', `Câu ${invalid.order} chưa có đáp án đúng`);
        return;
      }
      useQuizDraftStore.getState().setQuestions(finalQuestions);
    }
    router.push({
      pathname: ROUTES.LECTURER_ASSIGNMENTS.ASSIGN,
      params: {
        title: quizTitle,
        type: 'quiz',
        meta: `${live ? 'Trắc nghiệm' : 'Thiết kế UI/UX căn bản · Trắc nghiệm'} · ${totalQuestionsDisplay} câu · 10 điểm`,
      },
    });
  };
  const correctKeys = options
    .filter((o) => o.correct)
    .map((o) => o.key)
    .join(', ');

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Soạn câu hỏi</Text>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 150, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[24px] font-bold leading-[30px] tracking-[-0.5px] text-[#0f172a]">
            {quizTitle}
          </Text>
          <Text className="text-[13px] text-[#475569]">
            {totalQuestionsDisplay} câu · Tổng 10 điểm · Bước 2/3
          </Text>
        </View>

        {/* Added Questions Card */}
        <View className="gap-2.5 rounded-[20px] bg-white p-4">
          <Text className="text-[16px] font-bold text-[#0f172a]">
            Câu hỏi đã thêm · {totalQuestionsDisplay}
          </Text>

          {questions.map((q) => {
            const isEditing = q.id === activeQuestion.id;
            return (
              <Pressable
                key={q.id}
                onPress={() => selectQuestion(q)}
                className={`flex-row items-center justify-between rounded-[12px] px-3.5 py-3 ${
                  isEditing ? 'bg-[#dbeafe]' : 'bg-[#f8fafc]'
                }`}>
                <Text
                  className={`flex-1 pr-2 text-[13px] ${
                    isEditing ? 'font-semibold text-[#0f172a]' : 'text-[#0f172a]'
                  }`}
                  numberOfLines={1}>
                  Câu {q.order} · {q.title}
                </Text>
                <View className="flex-row items-center gap-1">
                  <Text className="text-[13px] font-semibold text-[#2563eb]">
                    {String(q.points).replace('.', ',')}đ
                  </Text>
                  {isEditing ? (
                    <Pencil size={13} color="#2563eb" />
                  ) : (
                    <Text className="text-[13px] text-[#2563eb]">›</Text>
                  )}
                </View>
              </Pressable>
            );
          })}

          <Pressable onPress={() => setShowAll((v) => !v)} className="pt-1">
            <Text className="text-[13px] font-semibold text-[#2563eb]">
              {showAll
                ? 'Thu gọn danh sách ↑'
                : `Xem ${Math.max(0, totalQuestionsDisplay - questions.length)} câu còn lại ↓`}
            </Text>
          </Pressable>
        </View>

        {/* + Câu mới | Từ ngân hàng > */}
        <View className="flex-row items-center justify-between">
          <Pressable onPress={handleAddNewQuestion} hitSlop={8}>
            <Text className="text-[14px] font-bold text-[#2563eb]">+ Câu mới</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              // Keep what is already written; bank picks are appended to the draft.
              if (live) useQuizDraftStore.getState().setQuestions(questions);
              router.push({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.QUESTION_BANK,
                params: { quizTitle },
              });
            }}
            hitSlop={8}>
            <Text className="text-[14px] font-bold text-[#2563eb]">Từ ngân hàng ›</Text>
          </Pressable>
        </View>

        {/* Loại câu hỏi Segmented 4-way */}
        <View className="gap-2">
          <Text className="text-[14px] font-bold text-[#0f172a]">Loại câu hỏi</Text>
          <View className="flex-row rounded-[14px] border border-[#e2e8f0] bg-white p-1">
            {QUESTION_TYPES.map((item) => {
              const active = qType === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setQType(item.key)}
                  className={`flex-1 items-center justify-center rounded-[10px] py-2.5 ${
                    active ? 'bg-[#2563eb]' : 'bg-transparent'
                  }`}>
                  <Text
                    className={`text-[12px] font-semibold ${
                      active ? 'text-white' : 'text-[#0f172a]'
                    }`}
                    numberOfLines={1}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Editing Badge */}
        <View className="self-start rounded-full bg-[#dbeafe] px-3 py-1.5">
          <Text className="text-[12px] font-semibold text-[#2563eb]">
            Đang sửa câu {activeQuestion.order} ·{' '}
            {qType === 'single'
              ? 'Chọn 1 đáp án đúng'
              : qType === 'multi'
                ? 'Chọn nhiều đáp án đúng'
                : qType === 'fill'
                  ? 'Điền từ ngắn'
                  : 'Tự luận ngắn'}
          </Text>
        </View>

        {/* Prompt Input */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Nội dung câu hỏi *</Text>
          <View className="min-h-[84px] rounded-[12px] border border-[#e2e8f0] bg-white p-3.5">
            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              multiline
              textAlignVertical="top"
              className="text-[14px] leading-[20px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Answer Options (for single / multi) */}
        {qType === 'single' || qType === 'multi' ? (
          <View className="gap-2.5">
            {options.map((opt) => (
              <Pressable
                key={opt.key}
                onPress={() => handleToggleCorrect(opt.key)}
                className={`flex-row items-center gap-3 rounded-[14px] border p-3.5 ${
                  opt.correct
                    ? 'border-[#2563eb] bg-[#dbeafe]'
                    : 'border-[#e2e8f0] bg-white'
                }`}>
                <View
                  className={`h-[22px] w-[22px] items-center justify-center rounded-full border ${
                    opt.correct ? 'border-[#2563eb] bg-[#2563eb]' : 'border-[#cbd5e1] bg-white'
                  }`}>
                  {opt.correct ? <Check size={13} color="#ffffff" /> : null}
                </View>
                <Text className="flex-1 text-[14px] text-[#0f172a]">
                  {opt.key}. {opt.text}
                </Text>
              </Pressable>
            ))}

            <Pressable onPress={handleAddOption} className="pt-0.5">
              <Text className="text-[13px] font-semibold text-[#2563eb]">
                + Thêm đáp án · {correctKeys || 'A'} là đáp án đúng
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="rounded-[14px] bg-white p-4">
            <Text className="text-[13px] text-[#475569]">
              Sinh viên sẽ nhập câu trả lời trực tiếp; giảng viên có thể thiết lập từ khóa chấm
              nhanh hoặc chấm tay sau khi nộp.
            </Text>
          </View>
        )}

        {/* Điểm câu hỏi * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-bold text-[#0f172a]">Điểm câu hỏi *</Text>
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
            <TextInput
              value={pointsText}
              onChangeText={setPointsText}
              keyboardType="decimal-pad"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom 2 Pill Buttons */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={handleSaveQuestion}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">Lưu câu hỏi</Text>
        </Pressable>
        <Pressable
          onPress={continueToAssign}
          className="h-[48px] items-center justify-center rounded-full border border-[#2563eb] bg-white">
          <Text className="text-[14px] font-semibold text-[#2563eb]">Tiếp tục · Giao bài</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
