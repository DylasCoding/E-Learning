import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { useAtRiskStudents } from '@/features/live/lecturer';
import { useMockDbStore } from '@/mocks/db';
import { openDirectConversation } from '@/mocks/remote';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

type AtRiskFilter = 'all' | 'score_drop' | 'absence' | 'missing' | 'empty';

/**
 * F085 — Sinh viên cần chú ý (Mặc định & Trống matching Figma 759:23321 & 759:23405)
 */
export default function AtRiskStudentsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [filter, setFilter] = useState<AtRiskFilter>('all');

  const live = !APP_CONFIG.useMockApi;
  const classes = useMockDbStore((s) => s.classes);
  const classId = live ? (id ?? classes.find((c) => c.status === 'active')?.id ?? '') : id || 'cls-ux01';
  const { data: atRisk } = useAtRiskStudents(classId || undefined);
  const showToast = useToastStore((s) => s.show);

  const visibleStudents = useMemo(() => {
    if (filter === 'empty') return [];
    if (filter === 'all') return atRisk;
    return atRisk.filter((s) => s.category === filter);
  }, [filter, atRisk]);

  const openChat = async (studentId: string) => {
    if (!live) {
      router.push({ pathname: ROUTES.SHARED.CHAT_DIRECT, params: { id: studentId === 'stu-2' ? 'conv-3' : 'conv-1' } });
      return;
    }
    try {
      const conversationId = await openDirectConversation(classId, studentId);
      router.push({ pathname: ROUTES.SHARED.CHAT_DIRECT, params: { id: conversationId } });
    } catch {
      showToast('Không mở được cuộc trò chuyện.', 'error');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Back Button Header */}
      <View className="h-[48px] justify-center px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[40px] w-[40px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 40, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Catalog Header matching Figma F085 */}
        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] font-bold tracking-wide text-[#2563eb]">NÉT HỌC</Text>
            <View className="rounded-full bg-[#7dd3fc] px-3 py-0.5">
              <Text className="text-[12px] font-bold text-[#0f172a]">Giảng viên</Text>
            </View>
          </View>
          <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.8px] text-[#0f172a]">
            Sinh viên cần chú ý
          </Text>
          <Text className="text-[14px] text-[#475569]">Nhận biết sớm, đồng hành kịp thời.</Text>
        </View>

        {/* Wrap Filter Chips matching Figma F085 */}
        <View className="flex-row flex-wrap gap-2">
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'score_drop', label: 'Điểm giảm' },
              { key: 'absence', label: 'Vắng học' },
              { key: 'missing', label: 'Chưa nộp bài' },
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

        {/* Meta Count Line (tap toggles empty preview per prototype 759:23350 -> 759:23405) */}
        <Pressable onPress={() => setFilter((f) => (f === 'empty' ? 'all' : 'empty'))}>
          <Text className="text-[13px] text-[#475569]">
            MAT101.01 – Toán cao cấp · {visibleStudents.length} sinh viên · cập nhật 14/10
          </Text>
        </Pressable>

        {/* List or Empty State */}
        {visibleStudents.length === 0 ? (
          <View className="mt-4 items-center gap-3 rounded-[20px] bg-white p-6">
            <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-[#dcfce7]">
              <CheckCircle2 size={28} color="#15803d" />
            </View>
            <Text className="text-center text-[18px] font-bold text-[#0f172a]">
              Lớp đang học ổn định
            </Text>
            <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
              Hiện không có sinh viên nào có dấu hiệu giảm điểm hay vắng học bất thường trong tiêu
              chí đã chọn.
            </Text>
            <Pressable
              onPress={() => setFilter('all')}
              className="mt-1 h-[42px] items-center justify-center rounded-full border border-[#2563eb] px-5">
              <Text className="text-[13px] font-semibold text-[#2563eb]">Xem tất cả</Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-4">
            {visibleStudents.map((stu) => (
              <View key={stu.id} className="gap-3 rounded-[20px] bg-white p-4">
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.LECTURER_REPORTS.STUDENT,
                      params: { id: stu.id, classId },
                    })
                  }
                  className="flex-row items-center gap-3">
                  <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#dbeafe]">
                    <Text className="text-[14px] font-bold text-[#0f172a]">{stu.initials}</Text>
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="text-[17px] font-bold text-[#0f172a]">{stu.studentName}</Text>
                    <Text className="text-[12px] text-[#475569]">{stu.classLabel}</Text>
                  </View>
                </Pressable>

                <View className="gap-1">
                  <Text className="text-[15px] font-bold text-[#a45309]">{stu.headline}</Text>
                  <Text className="text-[13px] text-[#475569]">{stu.detail}</Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <AlertCircle size={16} color="#475569" />
                  <Text className="text-[13px] font-semibold text-[#a45309]">{stu.priority}</Text>
                </View>

                <Pressable
                  onPress={() => void openChat(stu.id)}
                  className="h-[48px] items-center justify-center rounded-[12px] bg-[#2563eb]">
                  <Text className="text-[14px] font-semibold text-white">Nhắn tin</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
