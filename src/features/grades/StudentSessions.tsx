import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Result } from '@/components/layout/Resource';
import { BottomSheet, Button } from '@/components/ui';
import type { Meta } from '@/components/ui/Attachments';
import { useClass, useClasses } from '@/features/classes/services';
import { useResource } from '@/services/api/resources';

export type Leave = {
  id: string;
  reason: string;
  feedback?: string;
  status: 'draft' | 'pending' | 'cancelled' | 'approved' | 'rejected';
  submittedAt: string | null;
  updatedAt: string;
  files: Meta[];
};
export type Session = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  attendance: { status: 'present' | 'late' | 'absent' | 'excused' }[];
  leaves: Leave[];
};
const timeZone = 'Asia/Ho_Chi_Minh';
export const localDay = (value: string) =>
  new Date(value).toLocaleDateString('sv-SE', { timeZone });
export const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', { timeZone });
export const timeLabel = (value: string) =>
  new Date(value).toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' });
export const duration = (session: Session) =>
  timeLabel(session.startsAt) + '–' + timeLabel(session.endsAt) + ' · 1 buổi';
export const leaveLabels = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  cancelled: 'Đã hủy',
  draft: 'Bản nháp',
};

export function useStudentSessions() {
  const params = useLocalSearchParams<{
    classId?: string;
    month?: string;
    meetingId?: string;
    leaveId?: string;
  }>();
  const [today] = useState(() => localDay(new Date().toISOString()));
  const [month, setMonth] = useState(() =>
    /^20\d\d-(0[1-9]|1[0-2])$/.test(params.month ?? '') ? params.month! : today.slice(0, 7),
  );
  const [chosen, choose] = useState(params.classId);
  const first = useClasses('', 0, false, !chosen);
  const id = chosen ?? first.data?.[0]?.id ?? '';
  const course = useClass(id);
  const sessions = useResource<Session[]>(
    '/classes/' + id + '/sessions?month=' + month,
    !!id,
    15000,
  );
  const [year, number] = month.split('-').map(Number);
  const changeMonth = (delta: number) => {
    const next = new Date(Date.UTC(year, number - 1 + delta, 1)).toISOString().slice(0, 7);
    if (next.startsWith('20')) setMonth(next);
  };
  return { id, params, first, course, sessions, month, today, year, number, choose, changeMonth };
}
type Calendar = ReturnType<typeof useStudentSessions>;
export function MonthBar({ calendar: c }: { calendar: Calendar }) {
  return (
    <View className="flex-row items-center justify-between">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tháng trước"
        hitSlop={10}
        disabled={c.month === '2000-01'}
        onPress={() => c.changeMonth(-1)}
      >
        <ChevronLeft size={20} color="#2563eb" />
      </Pressable>
      <Text className="text-[15px] font-bold text-ink-primary">
        Tháng {c.number}, {c.year}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tháng sau"
        hitSlop={10}
        disabled={c.month === '2099-12'}
        onPress={() => c.changeMonth(1)}
      >
        <ChevronRight size={20} color="#2563eb" />
      </Pressable>
    </View>
  );
}
export function ClassField({
  calendar: c,
  required = false,
  onChange,
}: {
  calendar: Calendar;
  required?: boolean;
  onChange?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const classes = useClasses('', offset, false, open);
  return (
    <View className="gap-2">
      <Text className="text-[13px] leading-5 text-ink-primary">Lớp học{required ? ' *' : ''}</Text>
      <Pressable
        accessibilityLabel="Chọn lớp học"
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        className="h-12 flex-row items-center justify-between rounded-xl border border-border bg-surface px-4"
      >
        <Text className="flex-1 text-[14px] text-ink-primary" numberOfLines={1}>
          {c.course.data?.name ?? 'Chọn lớp học'}
        </Text>
        <ChevronDown size={18} color="#aaa" />
      </Pressable>
      <BottomSheet visible={open} title="Lớp học" scrollable onClose={() => setOpen(false)}>
        <Result query={classes} empty="Chưa có lớp học">
          {(rows) =>
            rows.map((row) => (
              <Button
                key={row.id}
                variant={row.id === c.id ? 'soft' : 'ghost'}
                label={row.name}
                onPress={() => {
                  if (row.id !== c.id) {
                    c.choose(row.id);
                    onChange?.();
                  }
                  setOpen(false);
                }}
              />
            ))
          }
        </Result>
        {offset > 0 && (
          <Button variant="ghost" label="Trang trước" onPress={() => setOffset(offset - 50)} />
        )}
        {classes.data?.length === 50 && (
          <Button variant="ghost" label="Trang sau" onPress={() => setOffset(offset + 50)} />
        )}
      </BottomSheet>
    </View>
  );
}
