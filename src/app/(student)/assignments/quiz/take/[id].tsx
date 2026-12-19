import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Clock, Flag, WifiOff } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, BottomSheet, Button, ConfirmModal } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  gradeQuiz,
  useAssignmentFlowStore,
  UX_QUIZ_QUESTIONS,
  type QuizQuestion,
  type QuizSubmissionState,
} from '@/features/assignments';
import {
  fromApiAnswers,
  saveQuizAnswers,
  submitQuizAttempt,
  toApiAnswers,
  toQuizQuestions,
  useQuizAttempt,
  type ApiAttempt,
} from '@/features/live/student';
import { HttpClientError } from '@/services/api';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

const TOTAL_SECONDS = 25 * 60;

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * F038 (1 đáp án) · F039 (Nhiều đáp án) · F040 (Điền từ) · F038-R (Mất kết nối)
 * F041 (Danh sách câu hỏi) · F042 (Xác nhận nộp & Tự động nộp khi hết giờ)
 */
export default function QuizTakeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const quizId = id ?? 'asg-2';
  const { data: attempt, error, loading } = useQuizAttempt(quizId);

  if (APP_CONFIG.useMockApi) {
    return <QuizTakeBody quizId={quizId} title="Tư duy thiết kế" questions={UX_QUIZ_QUESTIONS} totalSeconds={TOTAL_SECONDS} initialRemaining={TOTAL_SECONDS - 48} />;
  }
  if (!attempt) {
    return (
      <ScreenContainer className="items-center justify-center gap-4 bg-background px-6">
        {loading ? <ActivityIndicator color={NetHocColors.primary} /> : null}
        <Text className="text-center text-[15px] text-ink-secondary">
          {loading ? 'Đang chuẩn bị bài làm…' : (error ?? 'Không mở được bài kiểm tra.')}
        </Text>
        {!loading ? <Button label="Quay lại" onPress={() => router.back()} /> : null}
      </ScreenContainer>
    );
  }
  // Remaining time follows the server: the attempt expires at its deadline.
  const remaining = Math.max(0, Math.floor((new Date(attempt.expiresAt).getTime() - new Date(attempt.serverTime).getTime()) / 1000));
  return (
    <QuizTakeBody
      key={attempt.id}
      quizId={quizId}
      title={attempt.title}
      questions={toQuizQuestions(attempt.questions)}
      totalSeconds={attempt.duration * 60}
      initialRemaining={remaining}
      attempt={attempt}
    />
  );
}

interface QuizTakeBodyProps {
  quizId: string;
  title: string;
  questions: QuizQuestion[];
  totalSeconds: number;
  initialRemaining: number;
  attempt?: ApiAttempt;
}

function QuizTakeBody({ quizId, title, questions, totalSeconds, initialRemaining, attempt }: QuizTakeBodyProps) {
  const UX_QUIZ_QUESTIONS = questions;
  const TOTAL_SECONDS = totalSeconds;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(initialRemaining);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string[] | string>>(() =>
    attempt ? fromApiAnswers(attempt.questions, attempt.answers) : {}
  );
  const [flagged, setFlagged] = useState<string[]>([]);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeoutOpen, setTimeoutOpen] = useState(false);
  const [offlineDemo, setOfflineDemo] = useState(false);

  const setLastQuizResult = useAssignmentFlowStore((s) => s.setLastQuizResult);
  const submitAssignment = useMockDbStore((s) => s.submitAssignment);
  const showToast = useToastStore((s) => s.show);

  const question = UX_QUIZ_QUESTIONS[currentIdx];
  const isLast = currentIdx === UX_QUIZ_QUESTIONS.length - 1;
  const isLowTime = remainingSec <= 120;

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeoutOpen(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentAnswer = answers[question.id];
  const selectedIds = Array.isArray(currentAnswer) ? currentAnswer : [];
  const textAnswer = typeof currentAnswer === 'string' ? currentAnswer : '';
  const isFlagged = flagged.includes(question.id);

  const answeredCount = UX_QUIZ_QUESTIONS.filter((q) => {
    const a = answers[q.id];
    if (Array.isArray(a)) return a.length > 0;
    if (typeof a === 'string') return a.trim().length > 0;
    return false;
  }).length;

  const unansweredCount = UX_QUIZ_QUESTIONS.length - answeredCount;

  const toggleSingleOption = (optId: string) => {
    setAnswers((prev) => ({ ...prev, [question.id]: [optId] }));
  };

  const toggleMultiOption = (optId: string) => {
    setAnswers((prev) => {
      const existing = Array.isArray(prev[question.id]) ? (prev[question.id] as string[]) : [];
      const next = existing.includes(optId)
        ? existing.filter((x) => x !== optId)
        : [...existing, optId];
      return { ...prev, [question.id]: next };
    });
  };

  const toggleFlag = () => {
    setFlagged((prev) =>
      prev.includes(question.id)
        ? prev.filter((x) => x !== question.id)
        : [...prev, question.id]
    );
    showToast(isFlagged ? 'Đã bỏ đánh dấu câu hỏi' : 'Đã đánh dấu xem lại câu này', 'info');
  };

  // Saves answers on the server when moving between questions (live mode).
  const persist = () => {
    if (attempt) void saveQuizAnswers(attempt.id, toApiAnswers(attempt.questions, answers)).catch(() => undefined);
  };

  const finalizeSubmit = async () => {
    setConfirmOpen(false);
    setTimeoutOpen(false);
    if (attempt) {
      if (submitting) return;
      setSubmitting(true);
      try {
        const done = await submitQuizAttempt(quizId, attempt.id, toApiAnswers(attempt.questions, answers));
        const reviewed = toQuizQuestions(done.questions);
        const skipped = reviewed.filter((q) => {
          const a = answers[q.id];
          return !a || (Array.isArray(a) ? !a.length : !a.trim());
        }).length;
        const correct = done.questions.filter((q, i) => {
          const given = done.answers[i] ?? [];
          if (!q.key) return false;
          if (q.type === 'short') return Boolean(given[0]) && q.key.some((k) => k.trim().toLowerCase() === given[0].trim().toLowerCase());
          return given.length === q.key.length && given.every((g) => q.key!.includes(g));
        }).length;
        const result: QuizSubmissionState = {
          answers,
          flagged,
          elapsedSeconds: Math.round((Date.now() - new Date(done.startedAt).getTime()) / 1000),
          // -1 means the lecturer has not released results yet.
          score: done.score ?? -1,
          correctCount: correct,
          wrongCount: reviewed.length - skipped - correct,
          skippedCount: skipped,
          submittedAt: new Date().toISOString(),
        };
        setLastQuizResult(result, reviewed);
        router.replace({ pathname: ROUTES.STUDENT_ASSIGNMENTS.QUIZ_RESULT, params: { id: quizId } });
      } catch (err) {
        showToast(err instanceof HttpClientError ? err.message : 'Không nộp được bài.', 'error');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const result = gradeQuiz(answers, flagged, TOTAL_SECONDS - remainingSec);
    setLastQuizResult(result);
    submitAssignment(quizId, undefined, result.score);
    router.replace({ pathname: ROUTES.STUDENT_ASSIGNMENTS.QUIZ_RESULT, params: { id: quizId } });
  };

  const progressPct = Math.round(((currentIdx + 1) / UX_QUIZ_QUESTIONS.length) * 100);

  return (
    <ScreenContainer className="bg-background">
      {/* Top header */}
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => setConfirmOpen(true)}
            hitSlop={10}
            className="h-9 w-9 items-start justify-center">
            <Image
              source={require('@/assets/figma/icon-back.svg')}
              style={{ width: 22, height: 22 }}
              contentFit="contain"
            />
          </Pressable>
          <Text className="text-[16px] font-bold text-ink-primary" numberOfLines={1}>
            {title}
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={() => setOfflineDemo((v) => !v)}
            className={attempt ? 'hidden' : 'rounded-full border border-border bg-surface px-2.5 py-1'}>
            <Text className="text-[10px] font-semibold text-ink-secondary">
              {offlineDemo ? 'Online' : 'Test mất mạng'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setRemainingSec(isLowTime ? 1400 : 85)}
            className={attempt ? 'hidden' : 'rounded-full border border-border bg-surface px-2.5 py-1'}>
            <Text className="text-[10px] font-semibold text-ink-secondary">
              {isLowTime ? 'Đủ giờ' : 'Sắp hết giờ'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Progress & Timer Header matching Figma F038 */}
      <View className="gap-2 px-5 pb-3 pt-1">
        <View className="flex-row items-center justify-between">
          <Text className="text-[15px] font-bold text-ink-primary">
            Câu {currentIdx + 1}/{UX_QUIZ_QUESTIONS.length}
          </Text>
          <View
            className={cn(
              'flex-row items-center gap-1.5 rounded-full px-3 py-1',
              isLowTime ? 'bg-danger-soft' : 'bg-primary-soft'
            )}>
            <Clock
              size={14}
              color={isLowTime ? NetHocColors.error : NetHocColors.primary}
            />
            <Text
              className={cn(
                'text-[13px] font-bold',
                isLowTime ? 'text-danger' : 'text-primary'
              )}>
              {formatTimer(remainingSec)}
            </Text>
          </View>
        </View>

        <View className="h-[6px] w-full overflow-hidden rounded-full bg-primary-soft">
          <View
            className={cn('h-full rounded-full', isLowTime ? 'bg-danger' : 'bg-primary')}
            style={{ width: `${progressPct}%` }}
          />
        </View>

        <View className="flex-row items-center justify-between pt-0.5">
          <Text className="text-[12px] text-ink-secondary">
            {question.topic} · {question.points} điểm/câu
          </Text>
          <Pressable onPress={toggleFlag} hitSlop={8}>
            <Flag
              size={18}
              color={isFlagged ? NetHocColors.warning : NetHocColors.primary}
              fill={isFlagged ? NetHocColors.warning : 'transparent'}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingBottom: 24, gap: 16 }}
        keyboardShouldPersistTaps="handled">
        {/* F038-R Mất kết nối banner */}
        {offlineDemo ? (
          <View className="flex-row items-center gap-2.5 rounded-[12px] border border-warning/40 bg-warning-soft p-3">
            <WifiOff size={18} color={NetHocColors.warning} />
            <Text className="flex-1 text-[12px] font-medium text-warning">
              Mất kết nối mạng · Câu trả lời đang được lưu tạm trên thiết bị và sẽ tự đồng bộ lại.
            </Text>
          </View>
        ) : null}

        <Badge
          label={
            question.type === 'single'
              ? 'Chọn 1 đáp án'
              : question.type === 'multiple'
                ? 'Chọn nhiều đáp án'
                : 'Điền từ / Tự luận ngắn'
          }
          tone="primary"
        />

        <Text className="text-[20px] font-bold leading-[28px] text-ink-primary">
          {question.prompt}
        </Text>

        {/* Soft blue knowledge hint box matching Figma F038 */}
        {question.hintFlow ? (
          <View className="gap-2 rounded-[16px] bg-primary-soft p-4">
            <Text className="text-[12px] font-medium text-ink-secondary">Gợi nhớ kiến thức</Text>
            <View className="flex-row flex-wrap items-center gap-2">
              {question.hintFlow.map((stepText, idx) => (
                <Text key={stepText} className="text-[14px] font-bold text-ink-primary">
                  {idx > 0 ? `→  ${stepText}` : stepText}
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        {/* Question Options (F038 Single / F039 Multiple / F040 Short Text) */}
        {question.type === 'short_text' ? (
          <View className="gap-2">
            <TextInput
              multiline
              textAlignVertical="top"
              value={textAnswer}
              onChangeText={(v) => setAnswers((prev) => ({ ...prev, [question.id]: v }))}
              placeholder="Nhập câu trả lời ngắn của bạn..."
              placeholderTextColor={NetHocColors.textMuted}
              className="min-h-[120px] rounded-[16px] border border-border bg-surface p-4 text-[15px] text-ink-primary"
            />
            <Text className="text-[12px] text-ink-secondary">
              {textAnswer.trim() ? 'Đã điền câu trả lời' : 'Chưa điền câu trả lời'}
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {(question.options ?? []).map((opt) => {
              const selected = selectedIds.includes(opt.id);
              return (
                <Pressable
                  key={opt.id}
                  onPress={() =>
                    question.type === 'single'
                      ? toggleSingleOption(opt.id)
                      : toggleMultiOption(opt.id)
                  }
                  className={cn(
                    'flex-row items-center gap-3.5 rounded-[16px] border p-4',
                    selected
                      ? 'border-2 border-primary bg-primary-soft/50'
                      : 'border-border bg-surface active:bg-slate-50'
                  )}>
                  <View
                    className={cn(
                      'h-5 w-5 items-center justify-center border-2',
                      question.type === 'single' ? 'rounded-full' : 'rounded-[6px]',
                      selected ? 'border-primary bg-primary' : 'border-slate-300 bg-surface'
                    )}>
                    {selected ? (
                      question.type === 'single' ? (
                        <View className="h-2 w-2 rounded-full bg-white" />
                      ) : (
                        <Check size={13} color={NetHocColors.white} strokeWidth={3} />
                      )
                    ) : null}
                  </View>

                  <Text className="flex-1 text-[14px] font-medium leading-[20px] text-ink-primary">
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bottom Controls matching Figma F038 */}
      <View className="gap-3 border-t border-border bg-surface px-5 pb-4 pt-3">
        <View className="flex-row items-center justify-between">
          <Pressable
            disabled={currentIdx === 0}
            onPress={() => {
              persist();
              setCurrentIdx((i) => Math.max(0, i - 1));
            }}
            className={currentIdx === 0 ? 'opacity-35' : ''}>
            <Text className="text-[14px] font-semibold text-primary">‹ Câu trước</Text>
          </Pressable>

          <Pressable onPress={() => setNavigatorOpen(true)}>
            <Text className="text-[14px] font-semibold text-primary">
              Danh sách câu hỏi ({answeredCount}/{UX_QUIZ_QUESTIONS.length})
            </Text>
          </Pressable>
        </View>

        <Button
          label={isLast ? 'Nộp bài kiểm tra' : 'Câu tiếp theo →'}
          onPress={() => {
            persist();
            if (isLast) {
              setConfirmOpen(true);
            } else {
              setCurrentIdx((i) => i + 1);
            }
          }}
        />
      </View>

      {/* F041 — Danh sách câu hỏi (BottomSheet) */}
      <BottomSheet
        visible={navigatorOpen}
        title="Danh sách câu hỏi"
        subtitle={`Đã làm ${answeredCount}/${UX_QUIZ_QUESTIONS.length} câu · Đánh dấu ${flagged.length} câu`}
        onClose={() => setNavigatorOpen(false)}>
        <View className="gap-5">
          <View className="flex-row flex-wrap gap-3">
            {UX_QUIZ_QUESTIONS.map((q, idx) => {
              const ans = answers[q.id];
              const done = Array.isArray(ans) ? ans.length > 0 : Boolean(ans && ans.trim());
              const hasFlag = flagged.includes(q.id);
              const active = idx === currentIdx;

              return (
                <Pressable
                  key={q.id}
                  onPress={() => {
                    setCurrentIdx(idx);
                    setNavigatorOpen(false);
                  }}
                  className={cn(
                    'h-12 w-12 items-center justify-center rounded-[12px] border',
                    active
                      ? 'border-2 border-primary bg-primary'
                      : done
                        ? 'border-primary/40 bg-primary-soft'
                        : 'border-border bg-background'
                  )}>
                  <Text
                    className={cn(
                      'text-[14px] font-bold',
                      active ? 'text-white' : done ? 'text-primary' : 'text-ink-primary'
                    )}>
                    {idx + 1}
                  </Text>
                  {hasFlag ? (
                    <View className="absolute right-1 top-1 h-2 w-2 rounded-full bg-warning" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <Button
            label="Nộp bài kiểm tra"
            size="md"
            onPress={() => {
              setNavigatorOpen(false);
              setConfirmOpen(true);
            }}
          />
        </View>
      </BottomSheet>

      {/* F042 — Xác nhận nộp bài kiểm tra */}
      <ConfirmModal
        visible={confirmOpen}
        title="Xác nhận nộp bài kiểm tra?"
        description={
          unansweredCount > 0
            ? `Bạn vẫn còn ${unansweredCount} câu chưa trả lời. Sau khi nộp sẽ không thể chỉnh sửa.`
            : 'Bạn đã hoàn thành tất cả câu hỏi. Sẵn sàng nộp bài để xem kết quả?'
        }
        confirmLabel="Nộp bài ngay"
        cancelLabel="Làm tiếp"
        onConfirm={() => void finalizeSubmit()}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* F042 — Hết giờ tự động nộp */}
      <ConfirmModal
        visible={timeoutOpen}
        title="Đã hết thời gian làm bài"
        description="Hệ thống sẽ tự động lưu và nộp toàn bộ câu trả lời hiện tại của bạn."
        confirmLabel="Xem kết quả"
        cancelLabel="Đóng"
        onConfirm={() => void finalizeSubmit()}
        onCancel={() => void finalizeSubmit()}
      />
    </ScreenContainer>
  );
}
