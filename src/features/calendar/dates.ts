/** Date helpers for the calendar screens (weeks start on Monday, as in Vietnam). */
import type { MockCalendarEvent } from '@/mocks/db';

export const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export const WEEKDAY_LONG = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** Midnight of the given day in local time. */
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** 0 = Monday … 6 = Sunday. */
export const mondayIndex = (d: Date) => (d.getDay() + 6) % 7;
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -mondayIndex(d));

/** Cells of a month grid: leading/trailing nulls so the first day sits under its weekday. */
export function monthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array(mondayIndex(first)).fill(null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export const ddmm = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
export const ddmmyyyy = (d: Date) => `${ddmm(d)}/${d.getFullYear()}`;
export const monthTitle = (year: number, month: number) => `Tháng ${month + 1}, ${year}`;
export const longDay = (d: Date) => `${WEEKDAY_LONG[mondayIndex(d)]}, ${ddmmyyyy(d)}`;

/** "12 – 18/10/2026", or "29/09 – 05/10/2026" when the week spans two months. */
export function weekRangeLabel(start: Date) {
  const end = addDays(start, 6);
  return start.getMonth() === end.getMonth()
    ? `${start.getDate()} – ${ddmmyyyy(end)}`
    : `${ddmm(start)} – ${ddmmyyyy(end)}`;
}

/** Key for grouping events by day. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
export const eventDate = (ev: Pick<MockCalendarEvent, 'day' | 'month' | 'year'>) =>
  new Date(ev.year, ev.month - 1, ev.day);

/** Events grouped by day key, each day sorted by start time. */
export function groupByDay(events: MockCalendarEvent[]) {
  const map = new Map<string, MockCalendarEvent[]>();
  for (const ev of events) {
    const key = dayKey(eventDate(ev));
    const list = map.get(key) ?? [];
    list.push(ev);
    map.set(key, list);
  }
  for (const list of map.values()) list.sort((a, b) => a.startTime.localeCompare(b.startTime));
  return map;
}

/** Parses "DD/MM/YYYY"; null when it is not a real date. */
export function parseDate(text: string) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? d : null;
}

/** Parses "HH:mm"; null when invalid. */
export function parseTime(text: string) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return { hours: +m[1], minutes: +m[2] };
}
