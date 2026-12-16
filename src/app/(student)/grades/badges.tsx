import { useResource } from '@/services/api/resources';
import { ROUTES } from '@/constants/routes';
import { dateLabel } from '@/features/grades/StudentSessions';
import { Result } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { ClassHeader, StudentClassTabs } from '@/features/classes/components/StudentBoard';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';

import { STUDENT_BADGES, type AchievementBadge } from '@/features/grades';
import { cn } from '@/utils';

const artwork: Record<AchievementBadge['iconName'], number> = {
  cap: require('@/assets/figma/badge-attend.svg'),
  bolt: require('@/assets/figma/badge-ontime.svg'),
  thumb: require('@/assets/figma/badge-score.svg'),
  star: require('@/assets/figma/badge-perfect.svg'),
  flame: require('@/assets/figma/badge-streak.svg'),
  check: require('@/assets/figma/badge-complete.svg'),
};

/**
 * F050 — Huy hiệu & thành tích (Bộ sưu tập · Modal nhận huy hiệu mới) khớp Figma node 759:25380
 */
export default function BadgesScreen() {
  const demo = APP_CONFIG.useMockApi;
  const overview = useResource<{
    firstLesson: boolean;
    present: number;
    badges: { id: string; earned: boolean; date?: string; title?: string; score?: number }[];
  }>('/grades/achievements', !demo);
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const [selected, choose] = useState<string>();
  const badges = STUDENT_BADGES.map((def) => {
    const result = overview.data?.badges.find((b) => b.id === def.id);
    const earned = demo ? def.earned : !!result?.earned;
    const subtitle =
      !demo && def.id === 'b4'
        ? 'Có mặt 20 buổi · ' + (overview.data?.present ?? 0) + '/20'
        : def.subtitle;
    return {
      ...def,
      subtitle,
      earned,
      result,
    };
  });
  const earnedList = badges.filter((b) => b.earned);
  const latest = [...earnedList].sort((a, b) =>
    (b.result?.date ?? '').localeCompare(a.result?.date ?? ''),
  )[0];
  const current = earnedList.find((b) => b.id === selected);
  const close = () => choose(undefined);
  const lockedList = badges.filter((b) => !b.earned);
  const visible = filter === 'earned' ? earnedList : filter === 'locked' ? lockedList : badges;

  return (
    <ScreenContainer className="bg-background">
      <ClassHeader
        title="Huy hiệu & thành tích"
        back={() =>
          router.canGoBack() ? router.back() : router.replace(ROUTES.STUDENT_TABS.PROFILE)
        }
      />
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 32, gap: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-5">
          <Text className="text-[26px] leading-[31px] font-bold text-ink-primary">
            Nỗ lực được ghi nhận.
          </Text>
          <Text className="text-[14px] leading-5 text-ink-secondary">
            Mỗi huy hiệu là một câu chuyện tiến bộ.
          </Text>
        </View>

        {!demo && overview.error ? (
          <Result query={overview}>{() => null}</Result>
        ) : !demo && !overview.data ? (
          <Text>Đang tải huy hiệu…</Text>
        ) : (
          <>
            {/* Soft blue hero banner matching Figma F050 */}
            <Pressable
              disabled={!earnedList.length}
              onPress={() => choose(latest?.id)}
              className="h-[97px] justify-between rounded-[20px] bg-primary-soft p-4 active:opacity-90"
            >
              <View className="flex-row items-center gap-3">
                <Image
                  source={require('@/assets/figma/badge-award.svg')}
                  style={{ width: 36, height: 36 }}
                />
                <Text className="text-[24px] font-bold text-ink-primary">
                  {earnedList.length} / {badges.length} huy hiệu
                </Text>
              </View>
              <Text className="text-[13px] text-ink-primary">
                {latest
                  ? 'Bạn vừa mở khóa “' + latest.title + '”!'
                  : 'Tiếp tục học để mở khóa huy hiệu đầu tiên.'}
              </Text>
            </Pressable>

            {/* 3 Filter Pills */}
            <View className="flex-row gap-2.5">
              {(
                [
                  { key: 'all', label: `Tất cả · ${badges.length}` },
                  { key: 'earned', label: `Đã đạt · ${earnedList.length}` },
                  { key: 'locked', label: `Chưa đạt · ${lockedList.length}` },
                ] as const
              ).map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => setFilter(item.key)}
                  className={cn(
                    'h-[37px] flex-1 items-center justify-center rounded-full',
                    filter === item.key ? 'bg-primary' : 'bg-surface',
                  )}
                >
                  <Text
                    className={cn(
                      'text-[12px] font-semibold',
                      filter === item.key ? 'text-white' : 'text-ink-secondary',
                    )}
                  >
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
                    if (badge.earned) choose(badge.id);
                  }}
                  className="w-[48%] min-h-[190px] items-center justify-between gap-3 rounded-[20px] bg-surface px-3 py-4"
                >
                  <Image
                    source={artwork[badge.iconName]}
                    style={{ width: 60, height: 60, opacity: badge.earned ? 1 : 0.25 }}
                  />
                  <Text
                    className={cn(
                      'text-center text-[13px] leading-[19px] font-semibold',
                      badge.earned ? 'text-ink-primary' : 'text-ink-muted',
                    )}
                  >
                    {badge.title}
                  </Text>
                  <Text className="text-center text-[11px] leading-[16px] text-ink-secondary">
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
            {!visible.length && (
              <Text className="text-center text-ink-secondary">
                Chưa có huy hiệu trong mục này.
              </Text>
            )}
            {overview.data?.firstLesson && (
              <View className="gap-1 rounded-xl bg-primary-soft p-4">
                <Text className="font-semibold text-ink-primary">Khởi đầu</Text>
                <Text className="text-ink-secondary">Bạn đã hoàn thành bài học đầu tiên.</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
      <StudentClassTabs active={4} />

      <Modal visible={!!current} animationType="slide" onRequestClose={close}>
        {current && (
          <ScreenContainer bottomSafeArea>
            <ClassHeader title="Huy hiệu & thành tích" back={close} />
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 20 }}
            >
              <Text className="text-[26px] leading-[31px] font-bold text-ink-primary">
                Một cột mốc đáng nhớ!
              </Text>
              <View className="min-h-[516px] items-center justify-between rounded-[20px] bg-surface p-6">
                <View className="rounded-full bg-primary-soft px-3 py-1.5">
                  <Text className="text-[11px] font-semibold text-primary">HUY HIỆU MỚI</Text>
                </View>
                <Image source={artwork[current.iconName]} style={{ width: 104, height: 104 }} />
                <Text className="text-center text-[26px] leading-[38px] font-semibold text-ink-primary">
                  {current.title}!
                </Text>
                <Text className="text-center text-[14px] leading-5 text-ink-secondary">
                  {current.result?.score != null
                    ? 'Bạn đạt ' +
                      current.result.score.toFixed(1).replace('.', ',') +
                      ' điểm trong bài kiểm tra ' +
                      current.result.title +
                      '! '
                    : ''}
                  Nỗ lực của bạn thật đáng mừng!
                </Text>
                <View className="w-full items-center gap-3 rounded-[20px] bg-primary-soft p-4">
                  {current.result?.date && (
                    <Text className="text-[12px] text-ink-secondary">
                      Mở khóa ngày {dateLabel(current.result.date)}
                    </Text>
                  )}
                  <Text className="text-center text-[13px] font-semibold text-ink-primary">
                    Điều kiện · {current.subtitle.split(' · ')[0]}
                  </Text>
                </View>
                <Button size="lg" label="Tuyệt vời!" onPress={close} />
              </View>
              <Text className="text-center text-[13px] leading-[19px] text-ink-secondary">
                Đã mở khóa {earnedList.length}/{badges.length} huy hiệu. Tiếp tục hành trình và
                chinh phục những cột mốc mới nhé!
              </Text>
            </ScrollView>
            <View className="px-5 pt-4" style={{ paddingBottom: Platform.OS === 'web' ? 44 : 16 }}>
              <Button label="Xem bộ sưu tập huy hiệu" size="lg" onPress={close} />
            </View>
          </ScreenContainer>
        )}
      </Modal>
    </ScreenContainer>
  );
}
