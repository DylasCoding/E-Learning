import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { type AttendanceDayStatus } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { vnMonth, vnParts } from '@/features/live/format';
import { useStudentAttendance, useStudentGrades } from '@/features/live/student';
import { cn } from '@/utils';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
/** Month grid starting on Monday for a "YYYY-MM" month. */
function calendarCells(month: string): (number | null)[] {
  const [y, m] = month.split('-').map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return cells;
}

function getCellStyle(status: AttendanceDayStatus) {
  switch (status) {
    case 'present':
      return { bg: 'bg-success-soft', text: 'text-success' };
    case 'late':
      return { bg: 'bg-warning-soft', text: 'text-warning' };
    case 'absent':
      return { bg: 'bg-danger-soft', text: 'text-danger' };
    case 'excused':
      return { bg: 'bg-primary-soft', text: 'text-primary' };
    default:
      return { bg: 'bg-transparent', text: 'text-ink-muted' };
  }
}

/**
 * F048 — Điểm danh của tôi (Tháng 10/2026) khớp Figma node 759:25091
 */
export default function MyAttendanceScreen() {
  const [classIdx, setClassIdx] = useState(0);
  const [monthDelta, setMonthDelta] = useState(0);
  const { data: MOCK_CLASS_GRADES } = useStudentGrades();
  const selectedClass = MOCK_CLASS_GRADES[classIdx % Math.max(MOCK_CLASS_GRADES.length, 1)];
  // Offline fixtures describe October 2026; live data follows the current month.
  const month = APP_CONFIG.useMockApi ? '2026-10' : vnMonth(monthDelta);
  const { data: OCTOBER_2026_ATTENDANCE } = useStudentAttendance(selectedClass?.id, month);
  const CALENDAR_CELLS = calendarCells(month);
  const [year, monthNumber] = month.split('-').map(Number);
  const [now] = useState(() => vnParts(Date.now()));
  const todayDay = APP_CONFIG.useMockApi
    ? 16
    : now.year === year && now.month === monthNumber
      ? now.day
      : -1;
  const marks = Object.values(OCTOBER_2026_ATTENDANCE);
  const count = (status: AttendanceDayStatus) => marks.filter((m) => m === status).length;
  const held = marks.filter((m) => m !== 'none').length;
  if (!selectedClass) return <ScreenContainer className="bg-background" />;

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
        <Text className="text-[16px] font-bold text-ink-primary">Điểm danh của tôi</Text>
      </View>

      <View className="flex-1 justify-between">
        <ScrollView
          className="flex-1 px-5 pt-1"
          contentContainerStyle={{ paddingBottom: 24, gap: 16 }}
          showsVerticalScrollIndicator={false}>
          <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
            Có mặt để tiến xa.
          </Text>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-ink-primary">Lớp học</Text>
            <Pressable
              onPress={() => setClassIdx((i) => (i + 1) % MOCK_CLASS_GRADES.length)}
              className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4">
              <Text className="text-[14px] text-ink-primary">{selectedClass.className}</Text>
              <ChevronDown size={18} color={NetHocColors.textMuted} />
            </Pressable>
          </View>

          {/* Month Calendar Card matching Figma F048 */}
          <View className="gap-4 rounded-[20px] bg-surface p-4">
            <View className="flex-row items-center justify-between px-1">
              <Pressable onPress={() => setMonthDelta((d) => d - 1)} hitSlop={10}>
                <ChevronLeft size={18} color={NetHocColors.primary} />
              </Pressable>
              <Text className="text-[15px] font-bold text-ink-primary">
                Tháng {monthNumber}, {year}
              </Text>
              <Pressable onPress={() => setMonthDelta((d) => d + 1)} hitSlop={10}>
                <ChevronRight size={18} color={NetHocColors.primary} />
              </Pressable>
            </View>

            <View className="flex-row">
              {WEEKDAYS.map((day) => (
                <Text
                  key={day}
                  className="flex-1 text-center text-[12px] font-semibold text-ink-secondary">
                  {day}
                </Text>
              ))}
            </View>

            <View className="flex-row flex-wrap">
              {CALENDAR_CELLS.map((day, idx) => {
                if (!day) {
                  return <View key={`empty-${idx}`} className="h-11 w-[14.28%]" />;
                }
                const st = OCTOBER_2026_ATTENDANCE[day] ?? 'none';
                const styles = getCellStyle(st);
                const isToday = day === todayDay;

                return (
                  <View key={day} className="w-[14.28%] items-center py-1">
                    <View
                      className={cn(
                        'h-10 w-10 items-center justify-center rounded-[12px]',
                        styles.bg,
                        isToday && 'border-2 border-primary'
                      )}>
                      <Text className={cn('text-[13px] font-bold', styles.text)}>{day}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <View className="gap-2 pt-1">
              <View className="flex-row flex-wrap items-center gap-2">
                <Badge label="Có mặt" tone="success" />
                <Badge label="Trễ" tone="warning" />
                <Badge label="Vắng" tone="danger" />
              </View>
              <View className="flex-row items-center gap-2.5">
                <Badge label="Có phép" tone="primary" />
                <Text className="text-[12px] text-ink-secondary">Viền xanh: hôm nay</Text>
              </View>
            </View>
          </View>

          {/* Summary Card */}
          <View className="gap-2.5 rounded-[18px] bg-surface p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] text-ink-secondary">Tổng số buổi đã diễn ra</Text>
              <Text className="text-[14px] font-bold text-ink-primary">{held} buổi</Text>
            </View>
            <View className="flex-row flex-wrap gap-x-8 gap-y-1.5">
              <Text className="text-[13px] font-semibold text-ink-primary">{count('present')} có mặt</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">{count('late')} đi trễ</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">{count('excused')} có phép</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">{count('absent')} vắng</Text>
            </View>
          </View>
        </ScrollView>

        <View className="px-5 pb-4 pt-2">
          <Button
            label="+ Gửi đơn xin nghỉ"
            onPress={() => router.push(ROUTES.STUDENT_GRADES.LEAVE_REQUEST)}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
