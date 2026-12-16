import { Image } from 'expo-image';
import { Result } from '@/components/layout/Resource';
import { useGradeOverview } from '@/features/grades/services';
import { MOCK_CLASS_GRADES } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { ClassHeader, StudentClassTabs } from '@/features/classes/components/StudentBoard';
import { router } from 'expo-router';
import { Award, CalendarCheck, ChevronRight, TrendingUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, BottomSheet, SkeletonCard } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useDevScenarioStore } from '@/store';

const SEMESTERS = ['Học kỳ I · 2026–2027', 'Học kỳ II · 2025–2026'] as const;

/**
 * F045 — Bảng điểm tổng (Đã có điểm · Chưa có điểm) khớp Figma node 759:24898
 */
export default function GradesOverviewScreen() {
  const demo = APP_CONFIG.useMockApi;
  const [selecting, select] = useState(false);
  const [semIdx, setSemIdx] = useState(0);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const report = useGradeOverview(!demo);
  const semesters = demo ? SEMESTERS : [...new Set(report.data?.map((c) => c.semester))];
  const semester = semesters[semIdx % Math.max(1, semesters.length)];
  const classes = demo
    ? MOCK_CLASS_GRADES
    : (report.data ?? []).flatMap((row) =>
        row.semester === semester && row.average !== null
          ? [{ ...row, average: row.average, rank: '' }]
          : [],
      );
  const points = (report.data ?? []).filter((c) => c.semester === semester && c.average !== null);
  const scored = points.reduce((n, c) => n + c.scored, 0);
  const overallAvg = demo
    ? 8.2
    : scored
      ? points.reduce((n, c) => n + (c.average ?? 0) * c.scored, 0) / scored
      : 0;
  const isEmpty = demo ? scenario === 'empty' : !classes.length;

  return (
    <ScreenContainer className="bg-background">
      <ClassHeader
        title="Bảng điểm tổng"
        back={() =>
          router.canGoBack() ? router.back() : router.replace(ROUTES.STUDENT_TABS.PROFILE)
        }
      />
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 32, gap: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[26px] font-bold leading-[31px] text-ink-primary">
          Mỗi điểm số, một bước{'\n'}tiến.
        </Text>

        <View className="gap-2">
          <Text className="text-[13px] leading-5 text-ink-primary">Học kỳ</Text>
          <Pressable
            disabled={semesters.length < 2}
            onPress={() => select(true)}
            accessibilityRole="button"
            accessibilityLabel="Chọn học kỳ"
            className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4"
          >
            <Text className="text-[14px] text-ink-primary">{semester ?? 'Chưa có học kỳ'}</Text>
            <Image
              source={require('@/assets/figma/grades-dropdown.svg')}
              style={{ width: 24, height: 24 }}
            />
          </Pressable>
        </View>

        {!demo && report.error ? (
          <Result query={report}>{() => null}</Result>
        ) : !demo && report.isLoading ? (
          <SkeletonCard />
        ) : isEmpty ? (
          <View className="min-h-[462px] justify-between pt-[90px]">
            <View className="items-center gap-4 px-5">
              <View className="h-[88px] w-[88px] items-center justify-center rounded-full bg-primary-soft">
                <Image
                  source={require('@/assets/figma/grades-empty.svg')}
                  style={{ width: 40, height: 40 }}
                />
              </View>
              <Text className="text-[20px] font-semibold text-ink-primary">
                Học kỳ này chưa có điểm
              </Text>
              <Text className="text-center text-[14px] leading-5 text-ink-secondary">
                Điểm của bạn sẽ xuất hiện khi giảng viên chấm và công bố. Hãy tiếp tục hoàn thành
                các bài học nhé.
              </Text>
            </View>
            <Button
              label="Về lớp học"
              size="lg"
              onPress={() => router.replace(ROUTES.STUDENT_TABS.CLASSES)}
            />
          </View>
        ) : (
          <>
            {/* Soft blue GPA card matching Figma F045 */}
            <View className="h-[148px] justify-between rounded-[20px] bg-primary-soft p-4">
              <Text className="text-[11px] font-bold tracking-[0.5px] text-ink-secondary">
                ĐIỂM TRUNG BÌNH HỌC KỲ
              </Text>
              <View className="flex-row items-center justify-between">
                <Text className="text-[40px] font-semibold leading-[58px] text-primary">
                  {overallAvg.toFixed(1).replace('.', ',')}
                </Text>
                {demo && <Badge label="Giỏi" tone="success" />}
              </View>
              <Text className="text-[12px] text-ink-secondary">
                {classes.length} lớp có điểm{demo ? ' · Cập nhật ngày 16/10' : ''}
              </Text>
            </View>

            {/* Horizontal bar chart card matching Figma F045 */}
            <View className="min-h-[205px] justify-between gap-3 rounded-[12px] border border-[#e8e8e8] bg-surface p-4">
              <Text className="text-[16px] leading-[21px] text-ink-primary">
                Điểm trung bình theo lớp
              </Text>

              {classes.map((cls) => (
                <Pressable
                  key={cls.id}
                  className="gap-2"
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_GRADES.CLASS_DETAIL,
                      params: { id: cls.id },
                    })
                  }
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="flex-1 text-[13px] font-medium text-ink-primary">
                      {cls.className}
                    </Text>
                    <Text className="text-[14px] font-bold text-primary">
                      {cls.average.toFixed(1).replace('.', ',')}
                    </Text>
                  </View>
                  <View className="h-[4px] w-[81%] overflow-hidden rounded-full bg-primary-soft">
                    <View
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(cls.average * 10)}%` }}
                    />
                  </View>
                </Pressable>
              ))}
            </View>

            {/* Class detail list rows */}
            <View className="overflow-hidden rounded-[20px] bg-surface">
              {classes.map((cls, idx) => (
                <View key={cls.id}>
                  {idx > 0 ? <View className="mx-4 h-px bg-border" /> : null}
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_GRADES.CLASS_DETAIL,
                        params: { id: cls.id },
                      })
                    }
                    className="flex-row items-center justify-between px-4 py-2.5 active:bg-slate-50"
                  >
                    <Text className="flex-1 text-[14px] font-medium text-ink-secondary">
                      {cls.className}
                    </Text>
                    <View className="flex-row items-center gap-1">
                      <Text className="text-[14px] font-bold text-ink-primary">
                        {cls.average.toFixed(1).replace('.', ',')}
                        {cls.rank ? ' · ' + cls.rank : ''}
                      </Text>
                      <ChevronRight size={16} color={NetHocColors.textPrimary} />
                    </View>
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        )}
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_GRADES.PROGRESS)}
            className="flex-1 items-center gap-1.5 rounded-[14px] bg-surface p-3 active:opacity-85"
          >
            <TrendingUp size={18} color={NetHocColors.primary} />
            <Text className="text-[12px] font-semibold text-ink-primary">Tiến độ</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_GRADES.ATTENDANCE)}
            className="flex-1 items-center gap-1.5 rounded-[14px] bg-surface p-3 active:opacity-85"
          >
            <CalendarCheck size={18} color={NetHocColors.success} />
            <Text className="text-[12px] font-semibold text-ink-primary">Điểm danh</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push(ROUTES.STUDENT_GRADES.BADGES)}
            className="flex-1 items-center gap-1.5 rounded-[14px] bg-surface p-3 active:opacity-85"
          >
            <Award size={18} color={NetHocColors.warning} />
            <Text className="text-[12px] font-semibold text-ink-primary">Huy hiệu</Text>
          </Pressable>
        </View>
      </ScrollView>
      <BottomSheet title="Học kỳ" visible={selecting} scrollable onClose={() => select(false)}>
        {semesters.map((name, i) => (
          <Button
            key={name}
            label={name}
            variant={name === semester ? 'soft' : 'ghost'}
            onPress={() => {
              setSemIdx(i);
              select(false);
            }}
          />
        ))}
      </BottomSheet>
      <StudentClassTabs active={4} />
    </ScreenContainer>
  );
}
