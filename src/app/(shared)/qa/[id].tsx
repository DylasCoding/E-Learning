import { Discussion } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Heart, Send } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

/**
 * F091 — Chi tiết câu hỏi (Mặc định GV & HS + TOAST correct / comment)
 */
export default function QaQuestionDetailScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Discussion />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const user = useAuthStore((s) => s.user);
  const qaQuestions = useMockDbStore((s) => s.qaQuestions);
  const addQaAnswer = useMockDbStore((s) => s.addQaAnswer);
  const toggleQaAnswerHelpful = useMockDbStore((s) => s.toggleQaAnswerHelpful);
  const markQaAnswerCorrect = useMockDbStore((s) => s.markQaAnswerCorrect);
  const showPreset = useToastStore((s) => s.showPreset);

  const isLecturer = user?.role === 'lecturer';
  const [replyText, setReplyText] = useState('');

  const question = useMemo(
    () => qaQuestions.find((q) => q.id === id) ?? qaQuestions[0],
    [qaQuestions, id]
  );

  if (!question) return null;

  const handleSendReply = () => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    const authorName = user?.fullName ?? (isLecturer ? 'ThS. Trần Quốc Bảo' : 'Nguyễn Minh Anh');
    const initials = authorName
      .split(/\s+/)
      .slice(-2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();

    addQaAnswer(question.id, {
      authorName,
      authorRole: isLecturer ? 'lecturer' : 'student',
      initials,
      content: trimmed,
    });
    setReplyText('');
    showPreset('comment', 'Đã gửi câu trả lời');
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="h-[60px] flex-row items-center gap-3 border-b border-[#f1f5f9] bg-white px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-[15px] font-bold text-[#0f172a]">Chi tiết câu hỏi</Text>
          <Text className="text-[12px] text-[#475569]">{question.lessonTitle}</Text>
        </View>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1 bg-[#f8fafc]"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 20, gap: 16 }}
          showsVerticalScrollIndicator={false}>
          {/* Question Card */}
          <View className="gap-3 rounded-[20px] bg-white p-4">
            <View className="flex-row items-center gap-3">
              <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#dbeafe]">
                <Text className="text-[14px] font-bold text-[#0f172a]">{question.initials}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[15px] font-bold text-[#0f172a]">{question.authorName}</Text>
                <Text className="text-[12px] text-[#475569]">
                  {question.createdAt} · {question.classLabel}
                </Text>
              </View>
            </View>

            <Text className="text-[22px] font-bold leading-[28px] text-[#0f172a]">
              {question.title}
            </Text>
            <Text className="text-[14px] leading-[21px] text-[#475569]">{question.content}</Text>
          </View>

          <Text className="text-[18px] font-bold text-[#0f172a]">
            {question.answers.length} câu trả lời
          </Text>

          {/* Answer Cards */}
          {question.answers.map((ans) => (
            <View key={ans.id} className="gap-2.5 rounded-[20px] bg-white p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dbeafe]">
                  <Text className="text-[13px] font-bold text-[#0f172a]">{ans.initials}</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-bold text-[#0f172a]">{ans.authorName}</Text>
                  <Text className="text-[12px] text-[#475569]">{ans.createdAt}</Text>
                </View>
              </View>

              {ans.authorRole === 'lecturer' ? (
                <View className="self-start rounded-full bg-[#7dd3fc] px-3 py-0.5">
                  <Text className="text-[12px] font-bold text-[#0f172a]">Giảng viên</Text>
                </View>
              ) : null}

              {ans.isCorrect ? (
                <View className="flex-row items-center gap-1.5">
                  <Check size={15} color="#15803d" />
                  <Text className="text-[13px] font-bold text-[#15803d]">Câu trả lời đúng</Text>
                </View>
              ) : null}

              <Text className="text-[14px] leading-[21px] text-[#0f172a]">{ans.content}</Text>

              <View className="flex-row flex-wrap items-center gap-4 pt-1">
                <Pressable
                  onPress={() => toggleQaAnswerHelpful(question.id, ans.id)}
                  className="flex-row items-center gap-1.5">
                  <Heart
                    size={15}
                    color={NetHocColors.primary}
                    fill={ans.isHelpful ? NetHocColors.primary : 'transparent'}
                  />
                  <Text className="text-[13px] font-semibold text-[#2563eb]">
                    Hữu ích · {ans.helpfulCount}
                  </Text>
                </Pressable>

                {isLecturer ? (
                  <Pressable
                    onPress={() => {
                      markQaAnswerCorrect(question.id, ans.id);
                      showPreset('correct');
                    }}>
                    <Text className="text-[13px] font-semibold text-[#15803d]">
                      {ans.isCorrect ? 'Bỏ đánh dấu đúng' : 'Đánh dấu câu trả lời đúng'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Bottom Reply Composer */}
        <View className="flex-row items-center gap-2.5 border-t border-[#e2e8f0] bg-white px-4 py-3">
          <View className="h-[44px] flex-1 justify-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-4">
            <TextInput
              value={replyText}
              onChangeText={setReplyText}
              placeholder="Viết câu trả lời của bạn…"
              placeholderTextColor="#64748b"
              className="text-[14px] text-[#0f172a]"
              onSubmitEditing={handleSendReply}
            />
          </View>
          <Pressable
            onPress={handleSendReply}
            className={`h-[44px] w-[44px] items-center justify-center rounded-full ${
              replyText.trim() ? 'bg-[#2563eb]' : 'bg-[#dbeafe]'
            }`}>
            <Send size={18} color={replyText.trim() ? '#ffffff' : '#475569'} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
