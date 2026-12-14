import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { MessageSquare, Send } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { getInitials, INITIAL_CLASS_STUDENTS } from '@/features/lecturer/mockData';
import { useToastStore } from '@/store';

/**
 * F058 — Hồ sơ sinh viên trong lớp (chuyên cần, điểm TB, bài nộp, ghi chú GV)
 */
export default function LecturerStudentProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: string; classId?: string }>();
  const showToast = useToastStore((s) => s.show);

  const student =
    INITIAL_CLASS_STUDENTS.find((s) => s.id === id) ?? INITIAL_CLASS_STUDENTS[0];

  const [lecturerNote, setLecturerNote] = useState(
    student.riskLevel === 'warning'
      ? 'Cần nhắc nộp bổ sung bài tập tuần 6 và theo dõi chuyên cần.'
      : 'Tích cực phát biểu, hoàn thiện prototype đúng chuẩn.'
  );

  return (
    <ScreenContainer className="bg-background">
      {/* Header */}
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <Text className="text-[16px] font-bold text-ink-primary">Hồ sơ sinh viên</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Student Identity Card */}
        <View className="items-center gap-2.5 rounded-[20px] bg-surface p-5">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
            <Text className="text-[20px] font-bold text-primary">
              {getInitials(student.name)}
            </Text>
          </View>
          <View className="items-center gap-1">
            <Text className="text-[18px] font-bold text-ink-primary">{student.name}</Text>
            <Text className="text-[13px] text-ink-secondary">
              {student.studentCode} · {student.email}
            </Text>
          </View>
          <Badge
            label={student.riskLevel === 'warning' ? 'Cần quan tâm' : 'Tiến độ tốt'}
            tone={student.riskLevel === 'warning' ? 'warning' : 'success'}
          />
        </View>

        {/* 3 KPI Metrics */}
        <View className="flex-row gap-2.5">
          <View className="flex-1 items-center gap-1 rounded-[18px] bg-surface p-3.5">
            <Text className="text-[11px] font-semibold text-ink-secondary">Chuyên cần</Text>
            <Text className="text-[20px] font-bold text-primary">
              {student.attendanceRate}%
            </Text>
          </View>
          <View className="flex-1 items-center gap-1 rounded-[18px] bg-surface p-3.5">
            <Text className="text-[11px] font-semibold text-ink-secondary">Điểm TB</Text>
            <Text className="text-[20px] font-bold text-ink-primary">
              {student.gpa.toFixed(1)}
            </Text>
          </View>
          <View className="flex-1 items-center gap-1 rounded-[18px] bg-surface p-3.5">
            <Text className="text-[11px] font-semibold text-ink-secondary">Bài đã nộp</Text>
            <Text className="text-[20px] font-bold text-[#15803d]">
              {student.submittedCount}/{student.totalAssignments}
            </Text>
          </View>
        </View>

        {/* Recent submissions */}
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <Text className="text-[15px] font-bold text-ink-primary">Bài nộp gần đây</Text>
          {student.recentSubmissions.length === 0 ? (
            <Text className="text-[13px] text-ink-secondary">Chưa có bài nộp nào.</Text>
          ) : (
            student.recentSubmissions.map((sub) => (
              <View
                key={sub.id}
                className="flex-row items-center justify-between rounded-[14px] bg-background px-3.5 py-3">
                <View className="flex-1 pr-3">
                  <Text className="text-[14px] font-semibold text-ink-primary">{sub.title}</Text>
                  <Text className="mt-0.5 text-[12px] text-ink-secondary">{sub.date}</Text>
                </View>
                {sub.status === 'graded' ? (
                  <Badge label={sub.score ?? 'Đã chấm'} tone="success" />
                ) : sub.status === 'submitted' ? (
                  <Badge label="Chờ chấm" tone="primary" />
                ) : (
                  <Badge label="Chưa nộp" tone="danger" />
                )}
              </View>
            ))
          )}
        </View>

        {/* Lecturer private note */}
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <Text className="text-[15px] font-bold text-ink-primary">Ghi chú của giảng viên</Text>
          <TextInput
            value={lecturerNote}
            onChangeText={setLecturerNote}
            multiline
            textAlignVertical="top"
            placeholder="Nhập nhận xét hoặc lưu ý riêng cho sinh viên này…"
            placeholderTextColor="#94a3b8"
            className="min-h-[88px] rounded-[14px] border border-border bg-background p-3 text-[14px] text-ink-primary"
          />
          <Pressable
            onPress={() => showToast('Đã lưu ghi chú giảng viên', 'success')}
            className="flex-row items-center justify-center gap-1.5 self-end rounded-[12px] bg-primary-soft px-4 py-2">
            <Send size={14} color={NetHocColors.primary} />
            <Text className="text-[13px] font-semibold text-primary">Lưu ghi chú</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom Message CTA */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          label="Nhắn tin cho sinh viên"
          leftIcon={<MessageSquare size={16} color="#ffffff" />}
          onPress={() => {
            showToast(`Mở hội thoại với ${student.name}`, 'info');
            router.push(ROUTES.LECTURER_TABS.MESSAGES);
          }}
        />
      </View>
    </ScreenContainer>
  );
}
