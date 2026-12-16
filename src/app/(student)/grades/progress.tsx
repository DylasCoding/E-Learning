import { Result, go } from '@/components/layout/Resource';
import { useGradeOverview } from '@/features/grades/services';
import { MOCK_CLASS_GRADES } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { ClassHeader, StudentClassTabs } from '@/features/classes/components/StudentBoard';
import { router } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useState } from 'react';
import Svg, { Circle } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout';
import { Badge, BottomSheet, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';

/**
 * F047 — Tiến độ học tập (Donut chart 75% + tiến độ từng lớp) khớp Figma node 759:25024
 */
export default function LearningProgressScreen() {
  const demo = APP_CONFIG.useMockApi;
  const report = useGradeOverview(!demo);
  const classes = demo ? MOCK_CLASS_GRADES : (report.data ?? []);
  const [selecting, select] = useState(false);
  const [selected, setSelected] = useState(0);
  const semesters = [...new Set((report.data ?? []).map((c) => c.semester))];
  const semester = semesters[selected % Math.max(1, semesters.length)];
  const rows = demo ? classes : (report.data ?? []).filter((c) => c.semester === semester);
  const submitted = demo ? 18 : rows.reduce((n, c) => n + c.submitted, 0);
  const due = demo ? 24 : rows.reduce((n, c) => n + c.totalAssignments, 0);
  const late = demo ? 3 : rows.reduce((n, c) => n + c.late, 0);
  const pct = due ? Math.round((100 * submitted) / due) : 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct / 100);

  return (
    <ScreenContainer className="bg-background">
      <ClassHeader
        title="Tiến độ học tập"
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
          <Text className="text-[26px] font-bold leading-[31px] text-ink-primary">
            Từng bước nhỏ, tiến bộ lớn.
          </Text>
          <Text className="text-[14px] leading-5 text-ink-secondary">
            {demo ? 'Học kỳ I · Cập nhật ngày 16/10/2026' : (semester ?? '')}
          </Text>
        </View>

        {!demo && report.error ? (
          <Result query={report}>{() => null}</Result>
        ) : !demo && report.data === undefined ? (
          <Text>Đang tải tiến độ…</Text>
        ) : (
          <>
            {/* Donut Ring Card matching Figma F047 */}
            <View className="min-h-[170px] gap-3 rounded-[20px] bg-surface p-4">
              <View className="flex-row items-center justify-between">
                <Text className="text-[16px] font-bold text-ink-primary">Bài tập đã nộp</Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={demo || semesters.length < 2}
                  onPress={() => select(true)}
                  accessibilityLabel="Chọn học kỳ"
                  className="flex-row items-center gap-1"
                >
                  <Text className="text-[13px] text-ink-secondary">
                    {demo ? 'Học kỳ I' : (semester ?? '')}
                  </Text>
                  <ChevronDown size={15} color={NetHocColors.textMuted} />
                </Pressable>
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
                      strokeLinecap="butt"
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
                    <Text className="text-[14px] text-ink-secondary">
                      {due - submitted} bài cần làm
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View className="flex-row gap-2.5">
              <Badge label={`${submitted - late} bài đúng hạn`} tone="success" />
              <Badge label={`${late} bài trễ hạn`} tone="warning" />
            </View>

            <Text className="leading-[26px] text-[18px] font-bold text-ink-primary">
              Theo từng lớp
            </Text>

            <View className="gap-5">
              {rows.map((cls) => {
                const lessonPct = cls.lessonsTotal
                  ? Math.round((cls.lessonsWatched / cls.lessonsTotal) * 100)
                  : 0;
                return (
                  <View key={cls.id} className="min-h-[201px] gap-3 rounded-[20px] bg-surface p-4">
                    <Text className="text-[17px] leading-[25px] font-semibold text-ink-primary">
                      {cls.className}
                    </Text>

                    <View className="gap-3">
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
                      onPress={() =>
                        demo
                          ? router.push(ROUTES.STUDENT_LESSONS.LIST)
                          : go(ROUTES.STUDENT_LESSONS.LIST, undefined, { classId: cls.id })
                      }
                      className="pt-0.5"
                    >
                      <Text className="text-[13px] font-semibold text-primary">Tiếp tục học →</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
      <BottomSheet title="Học kỳ" visible={selecting} scrollable onClose={() => select(false)}>
        {semesters.map((name, i) => (
          <Button
            key={name}
            label={name}
            variant={name === semester ? 'soft' : 'ghost'}
            onPress={() => {
              setSelected(i);
              select(false);
            }}
          />
        ))}
      </BottomSheet>
      <StudentClassTabs active={4} />
    </ScreenContainer>
  );
}
