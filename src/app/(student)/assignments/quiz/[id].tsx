import { quizQuestions, type Work, type Attempt } from '@/features/assignments';
import { useResource, useWrite } from '@/services/api/resources';
import { Result, Hint, go } from '@/components/layout/Resource';
import { errorMessage } from '@/services/api/query';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ClipboardCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { cn } from '@/utils';

type QuizAccessStatus = 'open' | 'upcoming' | 'closed';

/**
 * F037 — Giới thiệu bài kiểm tra (Đang mở · Chưa mở · Đã đóng)
 * Khớp từng chi tiết Figma node 759:24128
 */
export default function QuizIntroScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useResource<Work>('/assignments/' + id, !!id && !APP_CONFIG.useMockApi, 15000);
  if (APP_CONFIG.useMockApi) return <Intro quizId={id ?? 'asg-2'} />;
  return (
    <Result query={query}>
      {(work) =>
        work.kind === 'quiz' ? (
          <Intro quizId={id} work={work} />
        ) : (
          <Hint>Không tìm thấy bài kiểm tra.</Hint>
        )
      }
    </Result>
  );
}
function Intro({ quizId, work }: { quizId: string; work?: Work }) {
  const [scenario, setStatus] = useState<QuizAccessStatus>('open');
  const now = work ? Date.parse(work.serverTime) : 0;
  const status = !work
    ? scenario
    : now < Date.parse(work.opensAt)
      ? 'upcoming'
      : now >= Date.parse(work.dueAt)
        ? 'closed'
        : 'open';
  const active = work?.attempts.find((attempt) => !attempt.finishedAt);
  const exhausted = work && !active && work.attempts.length >= work.attemptsAllowed;
  const start = useWrite<Attempt>('/assignments/' + quizId + '/attempts', (attempt) => {
    go(
      attempt.finishedAt
        ? ROUTES.STUDENT_ASSIGNMENTS.QUIZ_RESULT
        : ROUTES.STUDENT_ASSIGNMENTS.QUIZ_TAKE,
      attempt.id,
    );
  });
  const time = (value: string) =>
    new Date(value).toLocaleTimeString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
    }) +
    ' · ' +
    new Date(value).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  const statusMeta = {
    open: { label: 'Đang mở', tone: 'success' as const },
    upcoming: { label: 'Chưa mở', tone: 'warning' as const },
    closed: { label: 'Đã đóng', tone: 'neutral' as const },
  }[status];

  return (
    <ScreenContainer className="bg-background">
      <View className="h-14 flex-row items-center gap-3 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-6 items-start justify-center"
        >
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <Text className="text-[14px] font-bold text-ink-primary">Bài kiểm tra</Text>
      </View>

      <View className="flex-1 justify-between">
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 24, gap: 20 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-4 pt-4">
            <Badge label={statusMeta.label} tone={statusMeta.tone} />
            <Text className="text-[26px] leading-[38px] font-bold tracking-[-0.5px] text-ink-primary">
              {work?.title ?? 'Kiểm tra · Tư duy thiết kế'}
            </Text>
            <Text className="text-[14px] leading-5 text-ink-secondary">
              {work
                ? work.class.name + ' · GV ' + work.class.lecturer.fullName
                : 'Thiết kế UI/UX căn bản · GV Lý Quỳnh Trân'}
            </Text>
          </View>

          {/* Demo state toggle for 3 F037 frames */}
          {!work && (
            <View className="flex-row gap-2">
              {(
                [
                  { key: 'open', label: 'Đang mở' },
                  { key: 'upcoming', label: 'Chưa mở' },
                  { key: 'closed', label: 'Đã đóng' },
                ] as const
              ).map((s) => (
                <Pressable
                  key={s.key}
                  onPress={() => setStatus(s.key)}
                  className={cn(
                    'rounded-full px-3 py-1',
                    status === s.key ? 'bg-primary' : 'bg-surface',
                  )}
                >
                  <Text
                    className={cn(
                      'text-[11px] font-semibold',
                      status === s.key ? 'text-white' : 'text-ink-secondary',
                    )}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Soft blue highlight card matching Figma F037 */}
          <View className="gap-4 rounded-[20px] bg-primary-soft p-5">
            <View className="flex-row items-center gap-2.5">
              <ClipboardCheck size={24} color={NetHocColors.primary} />
              <Text className="flex-1 text-[18px] font-semibold text-ink-primary">
                Thử sức với kiến thức của bạn.
              </Text>
            </View>
            <View className="flex-row items-center">
              <Text className="flex-1 text-[24px] font-bold text-ink-primary">
                {work?.count ?? quizQuestions(quizId).length} câu
              </Text>
              <Text className="flex-1 text-[24px] font-bold text-ink-primary">
                {work?.duration ?? 25} phút
              </Text>
            </View>
          </View>

          {/* White Details Card */}
          <View className="gap-2.5 rounded-[18px] bg-surface p-4">
            {(work
              ? [
                  { k: 'Điểm tối đa', v: '10 điểm' },
                  { k: 'Số lần làm', v: work.attemptsAllowed + ' lần · ' + (work.attempts.length ? 'Đã dùng ' + work.attempts.length : 'Chưa sử dụng') },
                  { k: 'Mở bài', v: time(work.opensAt) },
                  { k: 'Đóng bài', v: time(work.dueAt) },
                ]
              : [
                  { k: 'Điểm tối đa', v: '10 điểm' },
                  { k: 'Điểm đạt', v: '5,0 / 10' },
                  { k: 'Số lần làm', v: '1 lần · Chưa sử dụng' },
                  { k: 'Mở bài', v: '08:00 · 15/10/2026' },
                  { k: 'Đóng bài', v: '22:00 · 15/10/2026' },
                ]
            ).map((row) => (
              <View key={row.k} className="flex-row gap-3">
                <Text className="text-[13px] leading-[19px] text-ink-secondary">{row.k}</Text>
                <Text className="flex-1 text-[13px] font-semibold text-ink-primary">{row.v}</Text>
              </View>
            ))}
          </View>

          <View className="gap-2">
            <Text className="text-[18px] font-bold text-ink-primary">Trước khi bắt đầu</Text>
            <Text className="text-[14px] leading-[20px] text-ink-primary">
              {work ? work.instructions : '• Gồm câu một đáp án, nhiều đáp án và điền từ.'}
              {'\n'}• Tổng điểm tối đa là 10 điểm.
              {'\n'}• Đồng hồ vẫn chạy khi bạn rời màn hình.{'\n'}• Hết giờ, hệ thống tự động nộp
              bài.
            </Text>
          </View>
          {work?.attempts.map((a) => (
            <Button
              key={a.id}
              variant="soft"
              label={
                'Lượt ' +
                a.number +
                ' · ' +
                (!a.finishedAt ? 'Đang làm' : a.score === null ? 'Chờ công bố' : a.score + '/10')
              }
              onPress={() =>
                go(
                  a.finishedAt
                    ? ROUTES.STUDENT_ASSIGNMENTS.QUIZ_RESULT
                    : ROUTES.STUDENT_ASSIGNMENTS.QUIZ_TAKE,
                  a.id,
                )
              }
            />
          ))}
        </ScrollView>
        <View className="gap-2 px-5 pb-11 pt-3">
          <Button
            label={
              active
                ? 'Tiếp tục làm bài'
                : exhausted
                  ? 'Đã hết lượt làm bài'
                  : status === 'upcoming'
                    ? 'Chưa tới giờ mở bài'
                    : status === 'closed'
                      ? 'Bài kiểm tra đã đóng'
                      : 'Bắt đầu làm bài'
            }
            disabled={!active && (status !== 'open' || exhausted)}
            loading={start.isPending}
            onPress={() => {
              if (!work) go(ROUTES.STUDENT_ASSIGNMENTS.QUIZ_TAKE, quizId, {}, true);
              else if (active) go(ROUTES.STUDENT_ASSIGNMENTS.QUIZ_TAKE, active.id);
              else start.mutate({});
            }}
          />
          {start.error && <Hint>{errorMessage(start.error)}</Hint>}
          <Text className="text-center text-[12px] text-ink-secondary">
            Bài làm được lưu tự động trong quá trình làm.
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}
