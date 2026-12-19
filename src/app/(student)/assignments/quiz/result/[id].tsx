import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { useAssignmentFlowStore, UX_QUIZ_QUESTIONS as FIXTURE_QUESTIONS } from '@/features/assignments';
import { ddmmyyyy, hhmm } from '@/features/live/format';
import { useQuizInfo } from '@/features/live/student';
import { cn, formatDuration } from '@/utils';

/**
 * F043 — Kết quả bài kiểm tra (Có điểm ngay · Chờ GV công bố)
 * Khớp từng chi tiết Figma node 759:24699
 */
export default function QuizResultScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const quizId = id ?? 'asg-2';
  const lastResult = useAssignmentFlowStore((s) => s.lastQuizResult);
  const { data: info } = useQuizInfo(quizId);
  const submittedLabel =
    lastResult && !APP_CONFIG.useMockApi
      ? `${hhmm(lastResult.submittedAt)} · ${ddmmyyyy(lastResult.submittedAt)}`
      : (lastResult?.submittedAt ?? '08:28:36 · 15/10/2026');
  const liveQuestions = useAssignmentFlowStore((s) => s.lastQuizQuestions);
  const UX_QUIZ_QUESTIONS = liveQuestions ?? FIXTURE_QUESTIONS;
  // A live attempt has score -1 until the lecturer releases results.
  const pending = lastResult?.score === -1;
  const [demoWaiting, setWaitingMode] = useState(false);
  const waitingMode = pending || demoWaiting;

  const score = lastResult?.score ?? 8.0;
  const correctCount = lastResult?.correctCount ?? 4;
  const wrongCount = lastResult?.wrongCount ?? 1;
  const skippedCount = lastResult?.skippedCount ?? 0;
  const answered = UX_QUIZ_QUESTIONS.length - skippedCount;
  const passed = score >= 5;

  return (
    <ScreenContainer className="bg-background">
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => router.replace(ROUTES.STUDENT_TABS.ASSIGNMENTS)}
            hitSlop={10}
            className="h-9 w-9 items-start justify-center">
            <Image
              source={require('@/assets/figma/icon-back.svg')}
              style={{ width: 22, height: 22 }}
              contentFit="contain"
            />
          </Pressable>
          <Text className="text-[16px] font-bold text-ink-primary">Kết quả bài kiểm tra</Text>
        </View>

        <Pressable
          onPress={() => setWaitingMode((w) => !w)}
          className={APP_CONFIG.useMockApi ? 'rounded-full border border-border bg-surface px-2.5 py-1' : 'hidden'}>
          <Text className="text-[11px] font-semibold text-ink-secondary">
            {waitingMode ? 'Xem có điểm' : 'Test chờ công bố'}
          </Text>
        </Pressable>
      </View>

      <View className="flex-1 justify-between">
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 24, gap: 16 }}
          showsVerticalScrollIndicator={false}>
          <View className="gap-1.5 pt-1">
            <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
              {waitingMode
                ? 'Đã nộp bài kiểm tra!'
                : passed
                  ? 'Bạn đã làm rất tốt!'
                  : 'Cần ôn tập thêm nhé!'}
            </Text>
            <Text className="text-[14px] text-ink-secondary">{info?.title ?? 'Kiểm tra · Tư duy thiết kế'}</Text>
          </View>

          {waitingMode ? (
            <View className="items-center gap-3 rounded-[20px] bg-surface p-6">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-warning-soft">
                <Clock size={30} color={NetHocColors.warning} />
              </View>
              <Badge label="Chờ giảng viên công bố điểm" tone="warning" />
              <Text className="text-center text-[13px] leading-[20px] text-ink-secondary">
                Bài làm của bạn đã được ghi nhận an toàn. Điểm số và đáp án chi tiết sẽ hiển thị
                ngay khi giảng viên công bố.
              </Text>
            </View>
          ) : (
            <View className="items-center gap-3.5 rounded-[20px] bg-surface p-6">
              <Text className="text-[13px] text-ink-secondary">Điểm của bạn</Text>

              {/* Big solid blue score circle matching Figma F043 */}
              <View
                className={cn(
                  'h-[96px] w-[96px] items-center justify-center rounded-full',
                  passed ? 'bg-primary' : 'bg-danger'
                )}>
                <Text className="text-[32px] font-bold text-white">
                  {score.toFixed(1).replace('.', ',')}
                </Text>
              </View>

              <Badge
                label={score >= 8 ? 'Giỏi · Đã đạt' : passed ? 'Khá · Đã đạt' : 'Chưa đạt'}
                tone={passed ? 'success' : 'danger'}
              />

              <Text className="text-[13px] text-ink-secondary">
                Thang điểm 10 · Điểm đạt 5,0
              </Text>
            </View>
          )}

          {/* Breakdown summary card matching Figma F043 */}
          <View className="gap-3.5 rounded-[20px] bg-surface p-4">
            {!waitingMode ? (
              <View className="flex-row gap-2">
                <Badge label={`${correctCount} đúng`} tone="success" />
                <Badge label={`${wrongCount} sai`} tone="danger" />
                <Badge label={`${skippedCount} bỏ trống`} tone="neutral" />
              </View>
            ) : null}

            <View className="gap-2">
              <View className="flex-row gap-3">
                <Text className="w-32 text-[13px] text-ink-secondary">Đã trả lời</Text>
                <Text className="flex-1 text-[13px] font-semibold text-ink-primary">
                  {answered} / {UX_QUIZ_QUESTIONS.length} câu
                </Text>
              </View>
              <View className="flex-row gap-3">
                <Text className="w-32 text-[13px] text-ink-secondary">Thời gian làm bài</Text>
                <Text className="flex-1 text-[13px] font-semibold text-ink-primary">
                  {formatDuration(lastResult?.elapsedSeconds ?? 1116)}
                </Text>
              </View>
              <View className="flex-row gap-3">
                <Text className="w-32 text-[13px] text-ink-secondary">Nộp lúc</Text>
                <Text className="flex-1 text-[13px] font-semibold text-ink-primary">
                  {submittedLabel}
                </Text>
              </View>
              <View className="flex-row gap-3">
                <Text className="w-32 text-[13px] text-ink-secondary">Lần làm</Text>
                <Text className="flex-1 text-[13px] font-semibold text-ink-primary">
                  {info ? `${info.attemptsUsed} / ${info.attemptsAllowed}` : '1 / 1'}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <View className="gap-2.5 px-5 pb-4 pt-3">
          {!waitingMode ? (
            <Button
              label="Xem lại bài & nhận xét"
              onPress={() =>
                router.push({
                  pathname: ROUTES.STUDENT_ASSIGNMENTS.QUIZ_REVIEW,
                  params: { id: quizId },
                })
              }
            />
          ) : null}
          <Button
            label="Về danh sách bài tập"
            variant="outline"
            onPress={() => router.replace(ROUTES.STUDENT_TABS.ASSIGNMENTS)}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
