import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CheckCircle2, XCircle } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useAssignmentFlowStore, UX_QUIZ_QUESTIONS as FIXTURE_QUESTIONS } from '@/features/assignments';

/**
 * F044 — Xem lại bài & nhận xét (Đáp án và giải thích)
 */
export default function QuizReviewScreen() {
  const lastResult = useAssignmentFlowStore((s) => s.lastQuizResult);
  const liveQuestions = useAssignmentFlowStore((s) => s.lastQuizQuestions);
  const UX_QUIZ_QUESTIONS = liveQuestions ?? FIXTURE_QUESTIONS;

  return (
    <ScreenContainer className="bg-background">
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
        <Text className="text-[16px] font-bold text-ink-primary">Xem lại bài & nhận xét</Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: 32, gap: 14 }}>
        {UX_QUIZ_QUESTIONS.map((q) => {
          const studentAns = lastResult?.answers[q.id];
          const isText = q.type === 'short_text';

          let isCorrect = false;
          if (isText && typeof studentAns === 'string') {
            isCorrect = (q.correctTextKeywords ?? []).some((kw) =>
              studentAns.toLowerCase().includes(kw)
            );
          } else if (Array.isArray(studentAns) && q.correctOptionIds) {
            isCorrect =
              [...studentAns].sort().join(',') === [...q.correctOptionIds].sort().join(',');
          }

          // Live answer keys stay hidden until the lecturer releases results.
          const keyKnown = Boolean(q.correctOptionIds?.length || q.correctTextKeywords?.length);
          return (
            <View key={q.id} className="gap-3 rounded-[18px] bg-surface p-4">
              <View className="flex-row items-center justify-between">
                <Badge label={`Câu ${q.order} · ${q.points} điểm`} tone="primary" />
                <View className="flex-row items-center gap-1">
                  {!keyKnown ? (
                    <Text className="text-[12px] font-semibold text-ink-secondary">Chờ công bố đáp án</Text>
                  ) : isCorrect ? (
                    <>
                      <CheckCircle2 size={16} color={NetHocColors.success} />
                      <Text className="text-[12px] font-semibold text-success">Đúng</Text>
                    </>
                  ) : (
                    <>
                      <XCircle size={16} color={NetHocColors.error} />
                      <Text className="text-[12px] font-semibold text-danger">Chưa đúng</Text>
                    </>
                  )}
                </View>
              </View>

              <Text className="text-[15px] font-bold leading-[22px] text-ink-primary">
                {q.prompt}
              </Text>

              {isText ? (
                <View className="gap-1.5 rounded-[12px] bg-background p-3">
                  <Text className="text-[12px] text-ink-secondary">
                    Bài làm của bạn:{' '}
                    <Text className="font-semibold text-ink-primary">
                      {typeof studentAns === 'string' && studentAns.trim()
                        ? studentAns
                        : '(Bỏ trống)'}
                    </Text>
                  </Text>
                  {q.sampleAnswer ? (
                    <Text className="text-[12px] text-success">
                      Đáp án gợi ý: <Text className="font-bold">{q.sampleAnswer}</Text>
                    </Text>
                  ) : null}
                </View>
              ) : (
                <View className="gap-2">
                  {(q.options ?? []).map((opt) => {
                    const isRightOpt = q.correctOptionIds?.includes(opt.id);
                    const picked = Array.isArray(studentAns) && studentAns.includes(opt.id);

                    return (
                      <View
                        key={opt.id}
                        className={
                          isRightOpt
                            ? 'rounded-[12px] border border-success/40 bg-success-soft/50 px-3 py-2.5'
                            : picked
                              ? keyKnown
                                ? 'rounded-[12px] border border-danger/40 bg-danger-soft/50 px-3 py-2.5'
                                : 'rounded-[12px] border border-primary/40 bg-primary-soft/50 px-3 py-2.5'
                              : 'rounded-[12px] bg-background px-3 py-2.5'
                        }>
                        <Text className="text-[13px] font-medium text-ink-primary">
                          {opt.label}
                          {isRightOpt ? '  ✓' : picked ? (keyKnown ? '  ✗' : '  (đã chọn)') : ''}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}

              <View className={q.explanation ? 'rounded-[12px] bg-primary-soft/60 p-3' : 'hidden'}>
                <Text className="text-[12px] font-bold text-primary">Giải thích</Text>
                <Text className="mt-1 text-[12px] leading-[18px] text-ink-secondary">
                  {q.explanation}
                </Text>
              </View>
            </View>
          );
        })}

        <Button
          label="Về danh sách bài tập"
          onPress={() => router.replace(ROUTES.STUDENT_TABS.ASSIGNMENTS)}
        />
      </ScrollView>
    </ScreenContainer>
  );
}
