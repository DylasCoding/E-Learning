/** Shared formatting for API data. Labels use Vietnam time (UTC+7). */
export const VN_OFFSET = 7 * 3600_000;
const pad = (n: number) => String(n).padStart(2, '0');

export function vnParts(iso: string | number | Date) {
  const d = new Date(new Date(iso).getTime() + VN_OFFSET);
  return {
    day: d.getUTCDate(),
    month: d.getUTCMonth() + 1,
    year: d.getUTCFullYear(),
    weekday: d.getUTCDay(),
    hh: pad(d.getUTCHours()),
    mm: pad(d.getUTCMinutes()),
  };
}
export const hhmm = (iso: string) => {
  const p = vnParts(iso);
  return `${p.hh}:${p.mm}`;
};
export const ddmmyyyy = (iso: string) => {
  const p = vnParts(iso);
  return `${pad(p.day)}/${pad(p.month)}/${p.year}`;
};
export const ddmm = (iso: string) => ddmmyyyy(iso).slice(0, 5);
export const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const SHORT_WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
/** "YYYY-MM" of a Vietnam calendar month, offset by `delta` months from now. */
export function vnMonth(delta = 0, now = Date.now()) {
  const p = vnParts(now);
  const d = new Date(Date.UTC(p.year, p.month - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export const rowsOf = <T>(v: T[] | { rows: T[] } | null | undefined): T[] =>
  Array.isArray(v) ? v : (v?.rows ?? []);

export const rankOf = (avg: number): 'Giỏi' | 'Khá' | 'Trung bình' =>
  avg >= 8 ? 'Giỏi' : avg >= 6.5 ? 'Khá' : 'Trung bình';

export function initialsOf(name: string) {
  const parts = name.replace(/^(TS|ThS|PGS|GS)\.\s*/i, '').trim().split(/\s+/);
  return ((parts.at(-2)?.[0] ?? '') + (parts.at(-1)?.[0] ?? '')).toUpperCase() || '?';
}

export const scoreVi = (n: number) => n.toFixed(1).replace('.', ',');

/** "dd/mm/yyyy" + "HH:mm" in Vietnam time → ISO instant, or null when unparsable. */
export function vnDateTime(date: string, time: string) {
  const d = date.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const t = time.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!d || !t) return null;
  const ms = Date.UTC(Number(d[3]), Number(d[2]) - 1, Number(d[1]), Number(t[1]), Number(t[2])) - VN_OFFSET;
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}
