import { LearningView } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Award, CheckCircle2, Flame, GraduationCap, Sparkles, Star, ThumbsUp, Zap } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { STUDENT_BADGES, type AchievementBadge } from '@/features/grades';
import { cn } from '@/utils';

function BadgeIcon({ name, earned }: { name: AchievementBadge['iconName']; earned: boolean }) {
  const color = earned ? NetHocColors.white : '#94a3b8';
  switch (name) {
    case 'cap':
      return <GraduationCap size={28} color={color} />;
    case 'bolt':
      return <Zap size={28} color={color} />;
    case 'thumb':
      return <ThumbsUp size={26} color={color} />;
    case 'flame':
      return <Flame size={28} color={color} />;
    case 'check':
      return <CheckCircle2 size={28} color={color} />;
    case 'star':
    default:
      return <Star size={28} color={color} />;
  }
}

/**
 * F050 — Huy hiệu & thành tích (Bộ sưu tập · Modal nhận huy hiệu mới) khớp Figma node 759:25380
 */
export default function BadgesScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LearningView report />;
}
function DemoScreen() {
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const [celebrateOpen, setCelebrateOpen] = useState(false);

  const earnedList = STUDENT_BADGES.filter((b) => b.earned);
  const lockedList = STUDENT_BADGES.filter((b) => !b.earned);
  const visible =
    filter === 'earned' ? earnedList : filter === 'locked' ? lockedList : STUDENT_BADGES;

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
        <Text className="text-[16px] font-bold text-ink-primary">Huy hiệu & thành tích</Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-1"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1.5">
          <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
            Nỗ lực được ghi nhận.
          </Text>
          <Text className="text-[14px] text-ink-secondary">
            Mỗi huy hiệu là một câu chuyện tiến bộ.
          </Text>
        </View>

        {/* Soft blue hero banner matching Figma F050 */}
        <Pressable
          onPress={() => setCelebrateOpen(true)}
          className="gap-2 rounded-[20px] bg-primary-soft p-5 active:opacity-90">
          <View className="flex-row items-center gap-3">
            <Award size={28} color={NetHocColors.primary} />
            <Text className="text-[26px] font-bold text-ink-primary">
              {earnedList.length} / {STUDENT_BADGES.length} huy hiệu
            </Text>
          </View>
          <Text className="text-[13px] text-ink-primary">
            Bạn vừa mở khóa “Điểm số tỏa sáng”! (Chạm để xem)
          </Text>
        </Pressable>

        {/* 3 Filter Pills */}
        <View className="flex-row gap-2.5">
          {(
            [
              { key: 'all', label: `Tất cả · ${STUDENT_BADGES.length}` },
              { key: 'earned', label: `Đã đạt · ${earnedList.length}` },
              { key: 'locked', label: `Chưa đạt · ${lockedList.length}` },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              className={cn(
                'flex-1 items-center rounded-full py-2.5',
                filter === item.key ? 'bg-primary' : 'bg-surface'
              )}>
              <Text
                className={cn(
                  'text-[12px] font-semibold',
                  filter === item.key ? 'text-white' : 'text-ink-secondary'
                )}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* 2-Column Badge Grid matching Figma F050 */}
        <View className="flex-row flex-wrap justify-between gap-y-3.5">
          {visible.map((badge) => (
            <Pressable
              key={badge.id}
              onPress={() => {
                if (badge.earned) setCelebrateOpen(true);
              }}
              className="w-[48%] items-center gap-2.5 rounded-[20px] bg-surface px-3.5 py-5">
              <View
                className="h-16 w-16 items-center justify-center rounded-full"
                style={{ backgroundColor: badge.accent }}>
                <BadgeIcon name={badge.iconName} earned={badge.earned} />
              </View>

              <Text
                className={cn(
                  'text-center text-[14px] font-bold',
                  badge.earned ? 'text-ink-primary' : 'text-ink-muted'
                )}>
                {badge.title}
              </Text>
              <Text className="text-center text-[12px] leading-[17px] text-ink-secondary">
                {badge.subtitle}
              </Text>

              {badge.earned ? (
                <Badge label="Đã đạt" tone="success" />
              ) : (
                <Text className="text-[12px] font-medium text-ink-muted">Chưa đạt</Text>
              )}
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* F050 — Modal nhận huy hiệu mới */}
      <Modal
        visible={celebrateOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCelebrateOpen(false)}>
        <Pressable
          onPress={() => setCelebrateOpen(false)}
          className="flex-1 items-center justify-center bg-black/55 px-6">
          <Pressable
            onPress={() => {}}
            className="w-full max-w-[340px] items-center gap-3 rounded-[24px] bg-surface p-6">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-primary">
              <ThumbsUp size={36} color={NetHocColors.white} />
            </View>
            <View className="flex-row items-center gap-1 rounded-full bg-warning-soft px-3 py-1">
              <Sparkles size={13} color={NetHocColors.warning} />
              <Text className="text-[12px] font-bold text-warning">Huy hiệu mới mở khóa!</Text>
            </View>
            <Text className="text-center text-[22px] font-bold text-ink-primary">
              Điểm số tỏa sáng
            </Text>
            <Text className="text-center text-[13px] leading-[20px] text-ink-secondary">
              Chúc mừng bạn đạt từ 8,0 điểm trong bài kiểm tra Tư duy thiết kế. Tiếp tục giữ vững
              phong độ nhé!
            </Text>
            <View className="mt-2 w-full">
              <Button label="Tuyệt vời!" size="md" onPress={() => setCelebrateOpen(false)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}
