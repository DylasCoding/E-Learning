import { Reading } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertCircle,
  MoreVertical,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { LessonCompleteModal } from '@/features/lessons';
import { useMockDbStore } from '@/mocks';
import { cn } from '@/utils';

type PlayerState = 'playing' | 'paused' | 'loading' | 'error';
type LessonTab = 'desc' | 'notes' | 'qa' | 'docs';

/**
 * F024 — Video player – dọc khớp từng chi tiết Figma node 759:17611
 */
export default function VideoLessonScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Reading />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [playerState, setPlayerState] = useState<PlayerState>('playing');
  const [activeTab, setActiveTab] = useState<LessonTab>('desc');
  const [completeOpen, setCompleteOpen] = useState(false);

  const lessons = useMockDbStore((s) => s.lessons);
  const notes = useMockDbStore((s) => s.notes);
  const completeLesson = useMockDbStore((s) => s.completeLesson);

  const lesson = lessons.find((l) => l.id === id) ?? lessons[1] ?? lessons[0];
  const lessonNotes = notes.filter((n) => n.lessonId === lesson.id);

  const handleMarkComplete = () => {
    completeLesson(lesson.id);
    setCompleteOpen(true);
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Borderless top bar matching Figma F024 */}
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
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
          <Text className="text-[16px] font-bold text-ink-primary">Thiết kế UI/UX căn bản</Text>
        </View>

        <Pressable
          onPress={() =>
            setPlayerState((prev) =>
              prev === 'playing' ? 'loading' : prev === 'loading' ? 'error' : 'playing'
            )
          }
          hitSlop={8}
          className="h-9 w-9 items-center justify-center">
          <MoreVertical size={20} color={NetHocColors.textMuted} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Video Viewport with real Figma cover preview & scrubber */}
        <View className="px-5">
          <View className="relative h-[210px] w-full overflow-hidden rounded-[8px] bg-[#0f172a]">
            {playerState === 'loading' ? (
              <View className="flex-1 items-center justify-center gap-2">
                <ActivityIndicator size="large" color={NetHocColors.white} />
                <Text className="text-[13px] text-white/85">Đang tải video…</Text>
              </View>
            ) : playerState === 'error' ? (
              <View className="flex-1 items-center justify-center gap-3 px-6">
                <AlertCircle size={30} color={NetHocColors.toastError} />
                <Text className="text-center text-[13px] font-semibold text-white">
                  Lỗi phát video. Vui lòng thử lại.
                </Text>
                <Button
                  label="Thử lại"
                  size="sm"
                  fullWidth={false}
                  leftIcon={<RotateCcw size={14} color={NetHocColors.white} />}
                  onPress={() => setPlayerState('playing')}
                />
              </View>
            ) : (
              <>
                <Image
                  source={require('@/assets/figma/class-cover-1.png')}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                />
                <View className="absolute inset-0 bg-black/25" />

                <View className="absolute bottom-3 left-4 right-4 gap-2">
                  <Text className="text-[13px] font-medium text-white">01:40 / 12:00</Text>
                  <View className="relative h-4 justify-center">
                    <View className="h-[3px] w-full rounded-full bg-white/50">
                      <View className="h-full w-1/5 rounded-full bg-primary" />
                    </View>
                    <View className="absolute left-[18%] h-4 w-4 rounded-full border-[3px] border-white bg-primary" />
                  </View>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Playback Control Bar matching Figma F024 */}
        <View className="flex-row items-center justify-between px-5">
          <Badge
            label={
              playerState === 'playing'
                ? 'Đang phát'
                : playerState === 'paused'
                  ? 'Tạm dừng'
                  : playerState === 'loading'
                    ? 'Đang tải'
                    : 'Lỗi'
            }
            tone={playerState === 'error' ? 'danger' : 'primary'}
          />

          <Pressable
            onPress={() =>
              setPlayerState((prev) => (prev === 'playing' ? 'paused' : 'playing'))
            }
            className="flex-row items-center gap-1.5">
            {playerState === 'playing' ? (
              <Pause size={15} color={NetHocColors.primary} />
            ) : (
              <Play size={15} color={NetHocColors.primary} />
            )}
            <Text className="text-[13px] font-semibold text-primary">
              {playerState === 'playing' ? 'Tạm dừng' : 'Tiếp tục'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.STUDENT_LESSONS.VIDEO_LANDSCAPE,
                params: { id: lesson.id },
              })
            }>
            <Text className="text-[13px] font-semibold text-primary">1× · HD · ↗</Text>
          </Pressable>
        </View>

        {/* Title & Prev/Next outline buttons matching Figma F024 */}
        <View className="gap-2 px-5">
          <Text className="text-[12px] font-semibold tracking-[0.4px] text-primary">
            CHƯƠNG 2 · TƯ DUY THIẾT KẾ
          </Text>
          <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
            07. Tư duy thiết kế
          </Text>
          <Text className="text-[14px] text-ink-secondary">GV Lý Quỳnh Trân · Video 12 phút</Text>
        </View>

        <View className="flex-row gap-3 px-5">
          <View className="flex-1">
            <Button
              label="← Bài trước"
              variant="outline"
              size="md"
              onPress={() => router.replace(ROUTES.STUDENT_LESSONS.LIST)}
            />
          </View>
          <View className="flex-1">
            <Button
              label="Bài sau →"
              variant="outline"
              size="md"
              onPress={() =>
                router.push({ pathname: ROUTES.STUDENT_LESSONS.READING, params: { id: 'les-3' } })
              }
            />
          </View>
        </View>

        {/* 4 Underline Tabs matching Figma F024 */}
        <View className="flex-row border-b border-border px-5">
          {(
            [
              { key: 'desc', label: 'Mô tả' },
              { key: 'notes', label: 'Ghi chú' },
              { key: 'qa', label: 'Hỏi đáp' },
              { key: 'docs', label: 'Tài liệu' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setActiveTab(tab.key);
                  if (tab.key === 'notes') {
                    router.push({
                      pathname: ROUTES.STUDENT_LESSONS.NOTES,
                      params: { id: lesson.id },
                    });
                  } else if (tab.key === 'docs') {
                    router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: 'les-4' } });
                  } else if (tab.key === 'qa') {
                    router.push(ROUTES.SHARED.QA_LIST);
                  }
                }}
                className={cn(
                  'flex-1 items-center border-b-2 pb-3',
                  active ? 'border-primary' : 'border-transparent'
                )}>
                <Text
                  className={cn(
                    'text-[13px] font-semibold',
                    active ? 'text-primary' : 'text-ink-secondary'
                  )}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Description Card matching Figma F024 */}
        <View className="gap-4 px-5">
          <View className="gap-3 rounded-[20px] bg-surface p-5">
            <Text className="text-[17px] font-bold text-ink-primary">
              Thiết kế từ góc nhìn người dùng
            </Text>
            <Text className="text-[14px] leading-[22px] text-ink-secondary">
              Khám phá 5 bước của tư duy thiết kế qua ví dụ ứng dụng đặt đồ ăn. Sau bài học, bạn có
              thể tìm đúng vấn đề trước khi đề xuất giải pháp.
            </Text>
            <Text className="text-[13px] leading-[22px] text-ink-secondary">
              00:00 · Giới thiệu{'   '}01:40 · Thấu cảm{'\n'}
              05:20 · Xác định vấn đề{'   '}08:30 · Ý tưởng
            </Text>
            <Text className="text-[12px] font-medium text-primary">
              Ghi chú hiện có: {lessonNotes.length} mốc thời gian
            </Text>
          </View>

          <Button label="Hoàn thành bài học" onPress={handleMarkComplete} />
        </View>
      </ScrollView>

      <LessonCompleteModal
        visible={completeOpen}
        lessonTitle="07. Tư duy thiết kế"
        onNextLesson={() => {
          setCompleteOpen(false);
          router.replace({ pathname: ROUTES.STUDENT_LESSONS.READING, params: { id: 'les-3' } });
        }}
        onBackToList={() => {
          setCompleteOpen(false);
          router.replace(ROUTES.STUDENT_LESSONS.LIST);
        }}
      />
    </ScreenContainer>
  );
}
