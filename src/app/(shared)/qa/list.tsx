import { Discussion } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { HelpCircle } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useDevScenarioStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

/**
 * F090 — Hỏi đáp bài học (Danh sách GV / Trống GV / Danh sách HS)
 */
export default function LessonQaListScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Discussion />;
}
function DemoScreen() {
  const user = useAuthStore((s) => s.user);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const qaQuestions = useMockDbStore((s) => s.qaQuestions);

  const isLecturer = user?.role === 'lecturer';
  const [filter, setFilter] = useState<'all' | 'unanswered'>('all');

  const visible = useMemo(() => {
    if (scenario === 'empty') return [];
    if (filter === 'unanswered') return qaQuestions.filter((q) => q.answers.length === 0);
    return qaQuestions;
  }, [qaQuestions, filter, scenario]);

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Back Button */}
      <View className="h-[48px] justify-center px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[40px] w-[40px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 110, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Catalog Header */}
        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] font-bold tracking-wide text-[#2563eb]">NÉT HỌC</Text>
            <View className="rounded-full bg-[#7dd3fc] px-3 py-0.5">
              <Text className="text-[12px] font-bold text-[#0f172a]">
                {isLecturer ? 'Giảng viên' : 'Sinh viên'}
              </Text>
            </View>
          </View>
          <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.8px] text-[#0f172a]">
            Hỏi đáp bài học
          </Text>
          <Text className="text-[14px] text-[#475569]">
            UX01 – Thiết kế giao diện UX01 · Cùng gỡ những điều chưa rõ.
          </Text>
        </View>

        {/* Filter Chips */}
        <View className="flex-row gap-2">
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'unanswered', label: 'Chưa trả lời' },
            ] as const
          ).map((chip) => {
            const active = filter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setFilter(chip.key)}
                className={`h-[40px] items-center justify-center rounded-full border px-4 ${
                  active ? 'border-[#2563eb] bg-[#2563eb]' : 'border-[#e2e8f0] bg-white'
                }`}>
                <Text
                  className={`text-[14px] font-semibold ${
                    active ? 'text-white' : 'text-[#0f172a]'
                  }`}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Lesson Group Header */}
        <View className="flex-row items-center justify-between pt-1">
          <Text className="text-[16px] font-bold text-[#0f172a]">
            {qaQuestions[0]?.lessonTitle ?? 'Bài 02 · Thiết kế Component & Variants'}
          </Text>
          <Text className="text-[13px] text-[#475569]">{visible.length} câu hỏi</Text>
        </View>

        {/* Question Cards or Empty State */}
        {visible.length === 0 ? (
          <View className="mt-4 items-center gap-3 rounded-[20px] bg-white p-6">
            <View className="h-[48px] w-[48px] items-center justify-center rounded-[14px] bg-[#dbeafe]">
              <HelpCircle size={22} color={NetHocColors.primary} />
            </View>
            <Text className="text-center text-[18px] font-bold text-[#0f172a]">
              Chưa có câu hỏi nào
            </Text>
            <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
              Mọi câu hỏi sinh viên đặt trong bài giảng sẽ xuất hiện tại đây để cả lớp cùng thảo
              luận.
            </Text>
          </View>
        ) : (
          <View className="gap-3.5">
            {visible.map((q) => {
              const hasAnswer = q.answers.length > 0;
              return (
                <Pressable
                  key={q.id}
                  onPress={() =>
                    router.push({ pathname: ROUTES.SHARED.QA_DETAIL, params: { id: q.id } })
                  }
                  className="gap-2.5 rounded-[20px] bg-white p-4 active:opacity-90">
                  <View className="flex-row items-center gap-3">
                    <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dbeafe]">
                      <Text className="text-[13px] font-bold text-[#0f172a]">{q.initials}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-[15px] font-bold text-[#0f172a]">{q.authorName}</Text>
                      <Text className="text-[12px] text-[#475569]">{q.createdAt}</Text>
                    </View>
                  </View>

                  <Text className="text-[16px] font-bold leading-[22px] text-[#0f172a]">
                    {q.title}
                  </Text>
                  <Text className="text-[14px] leading-[20px] text-[#475569]" numberOfLines={2}>
                    {q.content}
                  </Text>

                  <View className="flex-row items-center justify-between pt-1">
                    <Text
                      className={`text-[12px] font-semibold ${
                        hasAnswer ? 'text-[#475569]' : 'text-[#a45309]'
                      }`}>
                      {hasAnswer
                        ? `${q.answers.length} câu trả lời · Đã giải đáp`
                        : '0 câu trả lời'}
                    </Text>
                    {!hasAnswer ? (
                      <Text className="text-[12px] font-bold text-[#a45309]">Cần trả lời</Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Ask New Question CTA (shown prominently for Student, also available to Lecturer) */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-2">
        <Pressable
          onPress={() => router.push(ROUTES.SHARED.QA_NEW)}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">+ Đặt câu hỏi mới</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
