import { WorkDetail } from '@/features/assignments';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import {
  INITIAL_QUESTION_ANALYSIS,
  type QuestionAnalysisItem,
} from '@/features/lecturer/phase7MockData';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

/**
 * F081 — Phân tích câu hỏi (Mặc định · 40 lượt làm)
 */
export default function QuestionAnalysisScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <WorkDetail />;
}
function DemoScreen() {
  const { title } = useLocalSearchParams<{ id?: string; title?: string }>();
  const [selectedQuestion, setSelectedQuestion] = useState<QuestionAnalysisItem | null>(null);

  const quizTitle = title || 'Kiểm tra · Tư duy thiết kế';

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
          Phân tích câu hỏi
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
            Biết chỗ cần giảng lại.
          </Text>
          <Text className="text-[13px] text-[#475569]">
            {quizTitle} · 20 câu · 40 lượt làm
          </Text>
        </View>

        <View className="self-start flex-row items-center gap-1.5 rounded-full bg-[#dbeafe] px-4 py-2">
          <Text className="text-[13px] font-semibold text-[#2563eb]">UI/UX · UX01</Text>
          <ChevronDown size={14} color={NetHocColors.primary} />
        </View>

        {/* Priority Suggestion Banner */}
        <View className="gap-1 rounded-[18px] bg-[#dbeafe] p-4">
          <Text className="text-[15px] font-bold text-[#0f172a]">Ưu tiên câu 4 và câu 8</Text>
          <Text className="text-[13px] leading-[19px] text-[#475569]">
            Hai câu có tỉ lệ đúng dưới 70%. Nên ôn lại thấu cảm người dùng và kiểm chứng giả
            thuyết ở buổi học tới.
          </Text>
        </View>

        {/* Per-question Accuracy Card */}
        <View className="gap-4 rounded-[20px] bg-white p-4">
          <View className="gap-1">
            <Text className="text-[17px] font-bold text-[#0f172a]">Tỉ lệ đúng từng câu</Text>
            <Text className="text-[12px] leading-[18px] text-[#475569]">
              Mỗi câu 0,5 điểm · Hiển thị 10 câu đầu · Chạm để xem chi tiết
            </Text>
          </View>

          <View className="gap-3.5">
            {INITIAL_QUESTION_ANALYSIS.map((item) => {
              const isWeak = item.correctRate < 70;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedQuestion(item)}
                  className="gap-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="flex-1 pr-2 text-[14px] font-medium text-[#0f172a]">
                      {item.code}. {item.title}
                    </Text>
                    <Text
                      className={`text-[14px] font-bold ${
                        isWeak ? 'text-[#a45309]' : 'text-[#2563eb]'
                      }`}>
                      {item.correctRate}%
                    </Text>
                  </View>
                  <View className="h-[6px] overflow-hidden rounded-full bg-[#f1f5f9]">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${item.correctRate}%`,
                        backgroundColor: isWeak ? '#a45309' : '#2563eb',
                      }}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Outline Pill CTA */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={() => router.back()}
          className="h-[52px] items-center justify-center rounded-full border border-[#2563eb] bg-white">
          <Text className="text-[14px] font-semibold text-[#2563eb]">Về kết quả cả lớp</Text>
        </Pressable>
      </View>

      {/* Question Option Distribution Detail Sheet */}
      <BottomSheet
        visible={selectedQuestion !== null}
        title={
          selectedQuestion
            ? `${selectedQuestion.code}. ${selectedQuestion.title}`
            : 'Chi tiết câu hỏi'
        }
        onClose={() => setSelectedQuestion(null)}>
        {selectedQuestion ? (
          <View className="gap-3 pb-3">
            <Text className="text-[13px] text-[#475569]">
              Phân bố lựa chọn của 40 sinh viên (tỉ lệ đúng {selectedQuestion.correctRate}%):
            </Text>
            {selectedQuestion.distribution.map((row) => (
              <View key={row.option} className="gap-1">
                <View className="flex-row items-center justify-between">
                  <Text
                    className={`text-[13px] font-semibold ${
                      row.isCorrect ? 'text-[#15803d]' : 'text-[#0f172a]'
                    }`}>
                    Đáp án {row.option} {row.isCorrect ? '(Đúng)' : ''}
                  </Text>
                  <Text className="text-[13px] font-bold text-[#475569]">{row.pct}%</Text>
                </View>
                <View className="h-[8px] overflow-hidden rounded-full bg-[#f1f5f9]">
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${row.pct}%`,
                      backgroundColor: row.isCorrect ? '#15803d' : '#94a3b8',
                    }}
                  />
                </View>
              </View>
            ))}

            {selectedQuestion.suggestion ? (
              <View className="mt-1 rounded-[12px] bg-[#fef3c7] p-3">
                <Text className="text-[12px] leading-[18px] text-[#a45309]">
                  {selectedQuestion.suggestion}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </BottomSheet>
    </SafeAreaView>
  );
}
