import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ClipboardCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { UX_QUIZ_QUESTIONS } from '@/features/assignments';
import { ddmmyyyy, hhmm } from '@/features/live/format';
import { useQuizInfo } from '@/features/live/student';
import { useMockDbStore } from '@/mocks';
import { cn } from '@/utils';

type QuizAccessStatus = 'open' | 'upcoming' | 'closed';

/**
 * F037 — Giới thiệu bài kiểm tra (Đang mở · Chưa mở · Đã đóng)
 * Khớp từng chi tiết Figma node 759:24128
 */
export default function QuizIntroScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const quizId = id ?? 'asg-2';
  const live = !APP_CONFIG.useMockApi;
  const { data: info } = useQuizInfo(quizId);
  const [demoStatus, setStatus] = useState<QuizAccessStatus>('open');
  const outOfAttempts = Boolean(info && info.attemptsUsed >= info.attemptsAllowed);
  const status: QuizAccessStatus = live ? (outOfAttempts ? 'closed' : (info?.status ?? 'upcoming')) : demoStatus;
  const lecturerName = useMockDbStore(
    (st) => st.classes.find((c) => c.name === info?.className)?.lecturerName
  );

  const statusMeta = {
    open: { label: 'Đang mở', tone: 'success' as const },
    upcoming: { label: 'Chưa mở', tone: 'warning' as const },
    closed: { label: 'Đã đóng', tone: 'danger' as const },
  }[status];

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
        <Text className="text-[16px] font-bold text-ink-primary">Bài kiểm tra</Text>
      </View>

      <View className="flex-1 justify-between">
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 24, gap: 16 }}
          showsVerticalScrollIndicator={false}>
          <View className="gap-2 pt-1">
            <Badge label={statusMeta.label} tone={statusMeta.tone} />
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              {live ? (info?.title ?? 'Bài kiểm tra') : 'Kiểm tra · Tư duy thiết kế'}
            </Text>
            <Text className="text-[13px] text-ink-secondary">
              {live
                ? [info?.className, lecturerName ? `GV ${lecturerName}` : ''].filter(Boolean).join(' · ')
                : 'Thiết kế UI/UX căn bản · GV Lý Quỳnh Trân'}
            </Text>
          </View>

          {/* Demo state toggle for 3 F037 frames */}
          <View className={live ? 'hidden' : 'flex-row gap-2'}>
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
                  status === s.key ? 'bg-primary' : 'bg-surface'
                )}>
                <Text
                  className={cn(
                    'text-[11px] font-semibold',
                    status === s.key ? 'text-white' : 'text-ink-secondary'
                  )}>
                  {s.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Soft blue highlight card matching Figma F037 */}
          <View className="gap-4 rounded-[20px] bg-primary-soft p-5">
            <View className="flex-row items-center gap-2.5">
              <ClipboardCheck size={24} color={NetHocColors.primary} />
              <Text className="flex-1 text-[16px] font-bold text-ink-primary">
                Thử sức với kiến thức của bạn.
              </Text>
            </View>
            <View className="flex-row items-center gap-10">
              <Text className="text-[26px] font-bold text-ink-primary">
                {live ? (info?.count ?? 0) : UX_QUIZ_QUESTIONS.length} câu
              </Text>
              <Text className="text-[26px] font-bold text-ink-primary">{live ? (info?.duration ?? 0) : 25} phút</Text>
            </View>
          </View>

          {/* White Details Card */}
          <View className="gap-2.5 rounded-[18px] bg-surface p-4">
            {[
              { k: 'Điểm tối đa', v: '10 điểm' },
              { k: 'Điểm đạt', v: '5,0 / 10' },
              {
                k: 'Số lần làm',
                v: live && info
                  ? `${info.attemptsAllowed} lần · ${info.attemptsUsed ? `Đã dùng ${info.attemptsUsed}` : 'Chưa sử dụng'}`
                  : '1 lần · Chưa sử dụng',
              },
              { k: 'Mở bài', v: live && info ? `${hhmm(info.opensAt)} · ${ddmmyyyy(info.opensAt)}` : '08:00 · 15/10/2026' },
              { k: 'Đóng bài', v: live && info ? `${hhmm(info.dueAt)} · ${ddmmyyyy(info.dueAt)}` : '22:00 · 15/10/2026' },
            ].map((row) => (
              <View key={row.k} className="flex-row gap-3">
                <Text className="w-24 text-[13px] text-ink-secondary">{row.k}</Text>
                <Text className="flex-1 text-[13px] font-semibold text-ink-primary">{row.v}</Text>
              </View>
            ))}
          </View>

          <View className="gap-2">
            <Text className="text-[18px] font-bold text-ink-primary">Trước khi bắt đầu</Text>
            <Text className="text-[14px] leading-[24px] text-ink-primary">
              • Gồm câu một đáp án, nhiều đáp án và điền từ.{'\n'}• Tổng điểm tối đa là 10 điểm.
              {'\n'}• Đồng hồ vẫn chạy khi bạn rời màn hình.{'\n'}• Hết giờ, hệ thống tự động nộp
              bài.
            </Text>
          </View>
        </ScrollView>

        <View className="gap-2 px-5 pb-4 pt-3">
          <Button
            label={
              status === 'open'
                ? 'Bắt đầu làm bài'
                : status === 'upcoming'
                  ? 'Chưa tới giờ mở bài'
                  : outOfAttempts
                  ? 'Đã hết lượt làm bài'
                  : 'Bài kiểm tra đã đóng'
            }
            disabled={status !== 'open'}
            onPress={() =>
              router.replace({
                pathname: ROUTES.STUDENT_ASSIGNMENTS.QUIZ_TAKE,
                params: { id: quizId },
              })
            }
          />
          <Text className="text-center text-[12px] text-ink-secondary">
            Bài làm được lưu tự động trong quá trình làm.
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}
