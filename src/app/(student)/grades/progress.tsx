import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout';
import { Badge } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useStudentGrades } from '@/features/live/student';

/**
 * F047 — Tiến độ học tập (Donut chart 75% + tiến độ từng lớp) khớp Figma node 759:25024
 */
export default function LearningProgressScreen() {
  const { data: MOCK_CLASS_GRADES } = useStudentGrades();
  const submitted = MOCK_CLASS_GRADES.reduce((n, c) => n + c.submitted, 0);
  const total = MOCK_CLASS_GRADES.reduce((n, c) => n + c.totalAssignments, 0);
  const onTime = MOCK_CLASS_GRADES.reduce((n, c) => n + c.onTime, 0);
  const late = MOCK_CLASS_GRADES.reduce((n, c) => n + c.late, 0);
  const pct = total ? Math.round((submitted / total) * 100) : 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct / 100);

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
        <Text className="text-[16px] font-bold text-ink-primary">Tiến độ học tập</Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-1"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1.5">
          <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
            Từng bước nhỏ, tiến bộ lớn.
          </Text>
          <Text className="text-[13px] text-ink-secondary">
            Học kỳ I · Cập nhật ngày 16/10/2026
          </Text>
        </View>

        {/* Donut Ring Card matching Figma F047 */}
        <View className="gap-4 rounded-[20px] border border-border bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-[16px] font-bold text-ink-primary">Bài tập đã nộp</Text>
            <View className="flex-row items-center gap-1">
              <Text className="text-[13px] text-ink-secondary">Học kỳ I</Text>
              <ChevronDown size={15} color={NetHocColors.textMuted} />
            </View>
          </View>

          <View className="flex-row items-center gap-6">
            <View className="relative h-[108px] w-[108px] items-center justify-center">
              <Svg width={108} height={108}>
                <Circle
                  cx={54}
                  cy={54}
                  r={radius}
                  stroke={NetHocColors.primarySoft}
                  strokeWidth={12}
                  fill="none"
                />
                <Circle
                  cx={54}
                  cy={54}
                  r={radius}
                  stroke={NetHocColors.primary}
                  strokeWidth={12}
                  fill="none"
                  strokeDasharray={`${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  rotation={-90}
                  origin="54, 54"
                />
              </Svg>
              <Text className="absolute text-[18px] font-bold text-ink-primary">{pct}%</Text>
            </View>

            <View className="flex-1 gap-3.5">
              <View className="flex-row items-center gap-2.5">
                <View className="h-5 w-5 rounded-[6px] bg-primary" />
                <Text className="text-[14px] text-ink-secondary">{submitted} bài đã nộp</Text>
              </View>
              <View className="flex-row items-center gap-2.5">
                <View className="h-5 w-5 rounded-[6px] bg-primary-soft" />
                <Text className="text-[14px] text-ink-secondary">{Math.max(0, total - submitted)} bài cần làm</Text>
              </View>
            </View>
          </View>
        </View>

        <View className="flex-row gap-2.5">
          <Badge label={`${onTime} bài đúng hạn`} tone="success" />
          <Badge label={`${late} bài trễ hạn`} tone="warning" />
        </View>

        <Text className="pt-1 text-[18px] font-bold text-ink-primary">Theo từng lớp</Text>

        <View className="gap-3.5">
          {MOCK_CLASS_GRADES.map((cls) => {
            const lessonPct = Math.round((cls.lessonsWatched / cls.lessonsTotal) * 100);
            return (
              <View key={cls.id} className="gap-3 rounded-[20px] bg-surface p-5">
                <Text className="text-[18px] font-bold text-ink-primary">{cls.className}</Text>

                <View className="gap-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[13px] text-ink-secondary">
                      Bài học đã xem · {cls.lessonsWatched} / {cls.lessonsTotal}
                    </Text>
                    <Text className="text-[13px] font-bold text-ink-primary">{lessonPct}%</Text>
                  </View>
                  <View className="h-[6px] w-full overflow-hidden rounded-full bg-primary-soft">
                    <View
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${lessonPct}%` }}
                    />
                  </View>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-[13px] text-ink-secondary">Bài tập đã nộp</Text>
                  <Text className="text-[13px] font-bold text-ink-primary">
                    {cls.submitted} / {cls.totalAssignments}
                  </Text>
                </View>

                <View className="flex-row gap-2">
                  <Badge label={`${cls.onTime} đúng hạn`} tone="success" />
                  {cls.late > 0 ? <Badge label={`${cls.late} trễ hạn`} tone="warning" /> : null}
                </View>

                <Pressable
                  onPress={() => router.push(ROUTES.STUDENT_LESSONS.LIST)}
                  className="pt-0.5">
                  <Text className="text-[13px] font-semibold text-primary">Tiếp tục học →</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
