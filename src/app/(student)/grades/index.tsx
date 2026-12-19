import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Award, CalendarCheck, ChevronDown, ChevronRight, TrendingUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Card, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { rankOf } from '@/features/live/format';
import { useStudentGrades } from '@/features/live/student';
import { useDevScenarioStore } from '@/store';

const SEMESTERS = ['Học kỳ I · 2026–2027', 'Học kỳ II · 2025–2026'] as const;

/**
 * F045 — Bảng điểm tổng (Đã có điểm · Chưa có điểm) khớp Figma node 759:24898
 */
export default function GradesOverviewScreen() {
  const [semIdx, setSemIdx] = useState(0);
  const scenario = useDevScenarioStore((s) => s.scenario);

  const { data: grades } = useStudentGrades();
  const MOCK_CLASS_GRADES = grades;
  const isEmpty = scenario === 'empty' || grades.length === 0;
  const scored = grades.filter((g) => g.average > 0);
  const overallAvg = scored.length ? scored.reduce((sum, g) => sum + g.average, 0) / scored.length : 0;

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
        <Text className="text-[16px] font-bold text-ink-primary">Bảng điểm tổng</Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-1"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
          Mỗi điểm số, một bước tiến.
        </Text>

        <View className="gap-1.5">
          <Text className="text-[13px] font-semibold text-ink-primary">Học kỳ</Text>
          <Pressable
            onPress={() => setSemIdx((i) => (i + 1) % SEMESTERS.length)}
            className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4">
            <Text className="text-[14px] text-ink-primary">{SEMESTERS[semIdx]}</Text>
            <ChevronDown size={18} color={NetHocColors.textMuted} />
          </Pressable>
        </View>

        {/* Quick navigation strip to F047 Progress, F048 Attendance, F050 Badges */}
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_GRADES.PROGRESS)}
            className="flex-1 items-center gap-1.5 rounded-[14px] bg-surface p-3 active:opacity-85">
            <TrendingUp size={18} color={NetHocColors.primary} />
            <Text className="text-[12px] font-semibold text-ink-primary">Tiến độ</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_GRADES.ATTENDANCE)}
            className="flex-1 items-center gap-1.5 rounded-[14px] bg-surface p-3 active:opacity-85">
            <CalendarCheck size={18} color={NetHocColors.success} />
            <Text className="text-[12px] font-semibold text-ink-primary">Điểm danh</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_GRADES.BADGES)}
            className="flex-1 items-center gap-1.5 rounded-[14px] bg-surface p-3 active:opacity-85">
            <Award size={18} color={NetHocColors.warning} />
            <Text className="text-[12px] font-semibold text-ink-primary">Huy hiệu</Text>
          </Pressable>
        </View>

        {isEmpty ? (
          <Card bordered={false}>
            <EmptyState
              icon={<Award size={28} color={NetHocColors.primary} />}
              title="Chưa có điểm trong học kỳ này"
              description="Điểm bài tập và bài kiểm tra sau khi giảng viên công bố sẽ tự động cập nhật tại đây."
            />
          </Card>
        ) : (
          <>
            {/* Soft blue GPA card matching Figma F045 */}
            <View className="gap-2 rounded-[20px] bg-primary-soft p-5">
              <Text className="text-[11px] font-bold tracking-[0.5px] text-ink-secondary">
                ĐIỂM TRUNG BÌNH HỌC KỲ
              </Text>
              <View className="flex-row items-center justify-between">
                <Text className="text-[40px] font-bold tracking-[-1px] text-primary">
                  {overallAvg.toFixed(1).replace('.', ',')}
                </Text>
                <Badge label={rankOf(overallAvg)} tone="success" />
              </View>
              <Text className="text-[12px] text-ink-secondary">
                {scored.length} lớp có điểm
              </Text>
            </View>

            {/* Horizontal bar chart card matching Figma F045 */}
            <View className="gap-4 rounded-[20px] border border-border bg-surface p-5">
              <Text className="text-[16px] font-bold text-ink-primary">
                Điểm trung bình theo lớp
              </Text>

              {MOCK_CLASS_GRADES.map((cls) => (
                <View key={cls.id} className="gap-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="flex-1 text-[14px] font-medium text-ink-primary">
                      {cls.className}
                    </Text>
                    <Text className="text-[14px] font-bold text-primary">
                      {cls.average.toFixed(1).replace('.', ',')}
                    </Text>
                  </View>
                  <View className="h-[6px] w-full overflow-hidden rounded-full bg-primary-soft">
                    <View
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(cls.average * 10)}%` }}
                    />
                  </View>
                </View>
              ))}
            </View>

            {/* Class detail list rows */}
            <View className="overflow-hidden rounded-[20px] bg-surface">
              {MOCK_CLASS_GRADES.map((cls, idx) => (
                <View key={cls.id}>
                  {idx > 0 ? <View className="mx-4 h-px bg-border" /> : null}
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_GRADES.CLASS_DETAIL,
                        params: { id: cls.id },
                      })
                    }
                    className="flex-row items-center justify-between px-4 py-4 active:bg-slate-50">
                    <Text className="flex-1 text-[14px] font-medium text-ink-secondary">
                      {cls.className}
                    </Text>
                    <View className="flex-row items-center gap-1">
                      <Text className="text-[14px] font-bold text-ink-primary">
                        {cls.average.toFixed(1).replace('.', ',')} · {cls.rank}
                      </Text>
                      <ChevronRight size={16} color={NetHocColors.textPrimary} />
                    </View>
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
