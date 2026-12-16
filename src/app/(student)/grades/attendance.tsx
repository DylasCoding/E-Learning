import {
  ClassField,
  MonthBar,
  dateLabel,
  localDay,
  leaveLabels,
  useStudentSessions,
  type Session,
} from '@/features/grades/StudentSessions';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { Result, Hint } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  MOCK_CLASS_GRADES,
  OCTOBER_2026_ATTENDANCE,
  type AttendanceDayStatus,
} from '@/features/grades';
import { cn } from '@/utils';

import { useMockDbStore } from '@/mocks/db';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
// Oct 1, 2026 is Thursday -> 3 leading empty cells (T2, T3, T4)
const CALENDAR_CELLS: (number | null)[] = [
  null,
  null,
  null,
  ...Array.from({ length: 31 }, (_, i) => i + 1),
  null,
];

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
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Attendance />;
}
function DemoScreen() {
  const [classIdx, setClassIdx] = useState(0);
  const { attendance, studentId } = useMockDbStore();
  const selectedClass = MOCK_CLASS_GRADES[classIdx % MOCK_CLASS_GRADES.length];

  return (
    <ScreenContainer className="bg-background">
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center"
        >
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
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
            Có mặt để tiến xa.
          </Text>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-ink-primary">Lớp học</Text>
            <Pressable
              onPress={() => setClassIdx((i) => (i + 1) % MOCK_CLASS_GRADES.length)}
              className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4"
            >
              <Text className="text-[14px] text-ink-primary">{selectedClass.className}</Text>
              <ChevronDown size={18} color={NetHocColors.textMuted} />
            </Pressable>
          </View>

          {/* Month Calendar Card matching Figma F048 */}
          <View className="gap-4 rounded-[20px] bg-surface p-4">
            <View className="flex-row items-center justify-between px-1">
              <ChevronLeft size={18} color={NetHocColors.primary} />
              <Text className="text-[15px] font-bold text-ink-primary">Tháng 10, 2026</Text>
              <ChevronRight size={18} color={NetHocColors.primary} />
            </View>

            <View className="flex-row">
              {WEEKDAYS.map((day) => (
                <Text
                  key={day}
                  className="flex-1 text-center text-[12px] font-semibold text-ink-secondary"
                >
                  {day}
                </Text>
              ))}
            </View>

            <View className="flex-row flex-wrap">
              {CALENDAR_CELLS.map((day, idx) => {
                if (!day) {
                  return <View key={`empty-${idx}`} className="h-11 w-[14.28%]" />;
                }
                const st =
                  attendance[selectedClass.id + ':2026-10-' + day + ':1']?.[studentId] ??
                  OCTOBER_2026_ATTENDANCE[day] ??
                  'none';
                const styles = getCellStyle(st);
                const isToday = day === 16;

                return (
                  <View key={day} className="w-[14.28%] items-center py-1">
                    <View
                      className={cn(
                        'h-[38px] w-[42px] items-center justify-center rounded-[10px]',
                        styles.bg,
                        isToday && 'border-2 border-primary',
                      )}
                    >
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
              <Text className="text-[14px] font-bold text-ink-primary">12 buổi</Text>
            </View>
            <View className="flex-row flex-wrap gap-x-8 gap-y-1.5">
              <Text className="text-[13px] font-semibold text-ink-primary">8 có mặt</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">2 đi trễ</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">1 có phép</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">1 vắng</Text>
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

function Attendance() {
  const c = useStudentSessions();
  const [now] = useState(() => new Date().toISOString());
  const go = (session?: Session, leaveId?: string) =>
    router.push({
      pathname: ROUTES.STUDENT_GRADES.LEAVE_REQUEST,
      params: { classId: c.id, month: c.month, meetingId: session?.id, leaveId },
    });
  const first = (new Date(Date.UTC(c.year, c.number - 1, 1)).getUTCDay() + 6) % 7;
  const days = Array.from(
    { length: first + new Date(Date.UTC(c.year, c.number, 0)).getUTCDate() },
    (_, i) => (i < first ? null : i - first + 1),
  );
  return (
    <ScreenContainer bottomSafeArea>
      <ClassHeader
        title="Điểm danh của tôi"
        back={() =>
          router.canGoBack() ? router.back() : router.replace(ROUTES.STUDENT_GRADES.OVERVIEW)
        }
      />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 20 }}
      >
        <Text className="text-[26px] font-bold leading-[31px] text-ink-primary">
          Có mặt để tiến xa.
        </Text>
        <ClassField calendar={c} />
        {!c.id ? (
          <Result query={c.first} empty="Chưa có lớp học">
            {() => null}
          </Result>
        ) : (
          <Result query={c.course}>
            {() =>
              c.sessions.error || !c.sessions.data ? (
                <Result query={c.sessions}>{() => null}</Result>
              ) : (
                <Calendar calendar={c} rows={c.sessions.data} days={days} go={go} now={now} />
              )
            }
          </Result>
        )}
      </ScrollView>
      <View className="px-5 pt-4" style={{ paddingBottom: Platform.OS === 'web' ? 44 : 16 }}>
        <Button
          size="lg"
          label="+ Gửi đơn xin nghỉ"
          disabled={!c.course.data || c.course.data.archived}
          onPress={() => go()}
        />
      </View>
    </ScreenContainer>
  );
}

function Calendar({
  calendar: c,
  rows,
  days,
  go,
  now,
}: {
  calendar: ReturnType<typeof useStudentSessions>;
  rows: Session[];
  days: (number | null)[];
  go: (m: Session, leaveId?: string) => void;
  now: string;
}) {
  const count = (status: AttendanceDayStatus) =>
    rows.filter((m) => m.attendance[0]?.status === status).length;
  const requests = rows.flatMap((m) => m.leaves.map((l) => ({ m, l })));
  return (
    <>
      <View className="gap-3 rounded-[20px] bg-surface p-4">
        <MonthBar calendar={c} />
        <View className="flex-row">
          {WEEKDAYS.map((day) => (
            <Text
              key={day}
              className="flex-1 text-center leading-[14px] text-[12px] font-semibold text-ink-secondary"
            >
              {day}
            </Text>
          ))}
        </View>

        <View className="flex-row flex-wrap">
          {days.map((day, idx) => {
            if (!day) {
              return <View key={`empty-${idx}`} className="h-10 w-[14.28%]" />;
            }
            const date = c.month + '-' + String(day).padStart(2, '0');
            const matches = rows.filter((m) => localDay(m.startsAt) === date);
            const styles = getCellStyle(
              matches.find((m) => m.attendance.length)?.attendance[0]?.status ?? 'none',
            );
            const isToday = date === c.today;

            return (
              <Pressable
                key={day}
                className="h-[42px] w-[14.28%] items-center justify-center"
                accessibilityRole="button"
                accessibilityLabel={date}
                disabled={!matches.length}
                onPress={() => go(matches[0])}
              >
                <View
                  className={cn(
                    'h-[38px] w-[42px] items-center justify-center rounded-[10px]',
                    styles.bg,
                    date > c.today && 'opacity-60',
                    isToday && 'border-2 border-primary',
                  )}
                >
                  <Text className={cn('text-[13px]', styles.text, styles.bg!=='bg-transparent' && 'font-semibold')}>{day}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View className="gap-3">
          <View className="h-[25px] flex-row items-center gap-2">
            <Badge label="Có mặt" tone="success" />
            <Badge label="Trễ" tone="warning" />
            <Badge label="Vắng" tone="danger" />
          </View>
          <View className="h-[25px] flex-row items-center gap-2.5">
            <Badge label="Có phép" tone="primary" />
            <Text className="text-[12px] text-ink-secondary">Viền xanh: hôm nay</Text>
          </View>
        </View>
      </View>

      {/* Summary Card */}
      <View className="gap-3 rounded-[20px] bg-surface p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-[13px] text-ink-secondary">Tổng số buổi đã diễn ra</Text>
          <Text className="text-[14px] font-bold text-ink-primary">
            {rows.filter((m) => m.endsAt <= now).length} buổi
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-y-3">
          <Text className="w-1/2 text-[13px] leading-[19px] font-semibold text-ink-primary">
            {count('present')} có mặt
          </Text>
          <Text className="w-1/2 text-[13px] leading-[19px] font-semibold text-ink-primary">{count('late')} đi trễ</Text>
          <Text className="w-1/2 text-[13px] leading-[19px] font-semibold text-ink-primary">
            {count('excused')} có phép
          </Text>
          <Text className="w-1/2 text-[13px] leading-[19px] font-semibold text-ink-primary">{count('absent')} vắng</Text>
        </View>
      </View>

      {!rows.length && <Hint>Không có buổi học trong tháng này.</Hint>}
      <Text className="text-[18px] leading-[26px] font-semibold text-ink-primary">
        Đơn xin nghỉ của tôi
      </Text>
      {!requests.length && <Hint>Chưa có đơn xin nghỉ trong tháng này.</Hint>}
      {requests.map(({ m, l }) => (
        <Pressable
          accessibilityRole="button"
          key={l.id}
          onPress={() => go(m, l.id)}
          className="gap-2 rounded-[20px] bg-surface p-4"
        >
          <View className="flex-row justify-between">
            <Text className="text-[14px] font-semibold text-ink-primary">
              {dateLabel(m.startsAt)}
            </Text>
            <Badge
              label={leaveLabels[l.status]}
              tone={
                l.status === 'approved' ? 'success' : l.status === 'rejected' ? 'danger' : 'warning'
              }
            />
          </View>
          <Text className="text-[13px] text-ink-secondary">{m.title}</Text>
          <Text className="text-[13px] text-ink-primary" numberOfLines={2}>
            {l.reason}
          </Text>
        </Pressable>
      ))}
    </>
  );
}
