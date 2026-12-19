/**
 * Connects the screen store (useMockDbStore) to the Nest API.
 *
 * Screens keep reading the same store shape. When the app runs against the real API
 * (EXPO_PUBLIC_USE_MOCK_API is not "true"), this module:
 *  - loads the signed-in user's data from the API and maps it into that shape, and
 *  - replaces the store's write actions with ones that call the API, then reload
 *    only the affected slice.
 */
import { api, HttpClientError } from '@/services/api';
import { useToastStore } from '@/store/useToastStore';

import {
  useMockDbStore,
  type MockAnnouncement,
  type MockAssignment,
  type MockCalendarEvent,
  type MockClass,
  type MockConversation,
  type MockDbSnapshot,
  type MockLeaveRequest,
  type MockLesson,
  type MockLessonNote,
  type MockNotification,
  type MockQaQuestion,
  type MockUser,
  type UserRole,
} from './db';

// ---------------------------------------------------------------------------
// API shapes (only the fields this adapter reads)

interface Person {
  id: string;
  fullName: string;
}
interface ApiMe {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  studentCode?: string | null;
  department?: string | null;
  phone?: string | null;
  school?: string | null;
  schoolRequest?: string | null;
}
interface ApiClass {
  id: string;
  code: string;
  courseCode?: string;
  name: string;
  subject: string;
  semester: string;
  room: string;
  scheduleText: string;
  lecturerId: string;
  archived: boolean;
  chatDisabled: boolean;
  lecturer: Person;
  _count?: { enrollments?: number };
}
interface ApiProgress {
  seconds: number;
  completed: boolean;
}
interface ApiLesson {
  id: string;
  title: string;
  kind: 'reading' | 'pdf' | 'video';
  order: number;
  publishAt: string | null;
  chapter: { title: string; position: number };
  progress?: ApiProgress[];
}
interface ApiNote {
  id: string;
  lessonId: string;
  content: string;
  seconds: number;
  updatedAt: string;
}
interface ApiAnnouncement {
  id: string;
  classId: string;
  title: string;
  content: string;
  pinned: boolean;
  publishAt: string;
  _count?: { comments?: number };
  comments?: { id: string; content: string; createdAt: string; author: Person }[];
}
interface ApiAssignment {
  id: string;
  classId: string;
  kind: 'essay' | 'quiz';
  title: string;
  dueAt: string;
  published: boolean;
  className: string;
  status?: MockAssignment['status'];
  score?: number | null;
}
interface ApiAssignmentDetail {
  submittedCount?: number;
  submissions?: { grades?: { feedback?: string; state: string }[] }[];
}
interface ApiLeave {
  id: string;
  studentId: string;
  reason: string;
  status: string;
  submittedAt: string | null;
  updatedAt: string;
}
interface ApiSession {
  id: string;
  classId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  agenda?: string | null;
  leaves?: ApiLeave[];
}
interface ApiLecturerLeave extends ApiLeave {
  student: Person;
  meeting: { startsAt: string; class: { id: string; name: string } };
}
interface ApiConversation {
  id: string;
  group: boolean;
  title: string;
  className?: string;
  unreadCount?: number;
}
interface ApiMessage {
  id: string;
  seq: number;
  senderId: string;
  content: string;
  pinned: boolean;
  deleted: boolean;
  createdAt: string;
  sender: Person;
}
interface ApiThread {
  messages: ApiMessage[];
  /** Highest message seq another member has read (older APIs omit it). */
  readCursor?: number;
  group: boolean;
  classId: string;
  disabled: boolean;
}
interface ApiQuestion {
  id: string;
  lessonId: string;
  content: string;
  createdAt: string;
  author: Person;
  answers: {
    id: string;
    content: string;
    accepted: boolean;
    createdAt: string;
    author: Person;
    _count?: { votes?: number };
    votes?: unknown[];
  }[];
}
interface ApiEvent {
  id: string;
  ownerId: string;
  classId: string | null;
  title: string;
  startsAt: string;
  endsAt: string;
}
interface ApiNotification {
  id: string;
  event: string;
  title: string;
  path: string;
  read: boolean;
  createdAt: string;
}

const rowsOf = <T>(v: T[] | { rows: T[] }): T[] => (Array.isArray(v) ? v : (v?.rows ?? []));

// ---------------------------------------------------------------------------
// Formatting (all labels use Vietnam time, UTC+7)

const VN_OFFSET = 7 * 3600_000;
const vn = (iso: string | Date) => new Date(new Date(iso).getTime() + VN_OFFSET);
const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (iso: string) => {
  const d = vn(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};
const ddmmyyyy = (iso: string) => {
  const d = vn(iso);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
const sameVnDay = (a: string | Date, b: string | Date) => ddmmyyyy(String(new Date(a).toISOString())) === ddmmyyyy(String(new Date(b).toISOString()));
const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function whenLabel(iso: string) {
  const now = new Date();
  if (sameVnDay(iso, now)) return `Hôm nay · ${hhmm(iso)}`;
  if (sameVnDay(iso, new Date(now.getTime() - 86400_000))) return `Hôm qua · ${hhmm(iso)}`;
  return `${ddmmyyyy(iso).slice(0, 5)} · ${hhmm(iso)}`;
}
function relativeLabel(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return 'Vừa xong';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)} phút trước`;
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)} giờ trước`;
  if (diff < 2 * 86400_000) return 'Hôm qua';
  return ddmmyyyy(iso);
}
const secondsLabel = (s: number) => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
const labelSeconds = (label: string) => {
  const [m, s] = label.split(':').map((n) => Number.parseInt(n, 10));
  return Number.isFinite(m) ? m * 60 + (Number.isFinite(s) ? s : 0) : 0;
};
export const initialsOf = (name: string) => {
  const parts = name.replace(/^(TS|ThS|PGS|GS)\.\s*/i, '').trim().split(/\s+/);
  return ((parts.at(-2)?.[0] ?? '') + (parts.at(-1)?.[0] ?? '')).toUpperCase() || '?';
};
const COLORS = ['#2563eb', '#0f766e', '#7c3aed', '#db2777', '#ea580c', '#0891b2', '#475569'];
/** Builds an ISO instant from a Vietnam calendar date and "HH:mm". */
function vnInstant(day: number, month: number, year: number, time: string) {
  const [h, m] = time.split(':').map((n) => Number.parseInt(n, 10) || 0);
  return new Date(Date.UTC(year, month - 1, day, h, m) - VN_OFFSET).toISOString();
}
/** Parses "dd/mm/yyyy" (optionally with a "HH:mm ·" prefix) into an ISO instant, else null. */
function parseDateLabel(label: string, fallbackTime = '23:59') {
  const date = label.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!date) return null;
  const time = label.match(/(\d{1,2}):(\d{2})/)?.[0] ?? fallbackTime;
  return vnInstant(Number(date[1]), Number(date[2]), Number(date[3]), time);
}

// ---------------------------------------------------------------------------
// Session context kept between syncs (ids the store shape does not carry)

interface Context {
  me: MockUser | null;
  classes: Map<string, ApiClass>;
  sessions: Map<string, ApiSession[]>;
  lessonTitles: Map<string, { id: string; classId: string }>;
  latestSeq: Map<string, number>;
  messageText: Map<string, string>;
  eventIds: Set<string>;
}
const ctx: Context = {
  me: null,
  classes: new Map(),
  sessions: new Map(),
  lessonTitles: new Map(),
  latestSeq: new Map(),
  messageText: new Map(),
  eventIds: new Set(),
};

const setDb = (patch: Partial<MockDbSnapshot>) => useMockDbStore.setState(patch);
const db = () => useMockDbStore.getState();
const classColor = (classId: string) => {
  const ids = [...ctx.classes.keys()];
  return COLORS[Math.max(0, ids.indexOf(classId)) % COLORS.length];
};
const classLabel = (c: ApiClass) => `${c.courseCode || c.code} – ${c.name}`;

/** Runs async work with a small concurrency limit (the API throttles at 240 req/min). */
async function pool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    })
  );
  return out;
}

function report(err: unknown, fallback: string) {
  const message = err instanceof HttpClientError ? err.message : fallback;
  useToastStore.getState().show(message, 'error');
}

// ---------------------------------------------------------------------------
// Mapping

function mapMe(u: ApiMe): MockUser {
  return {
    id: u.id,
    email: u.email,
    password: '',
    fullName: u.fullName,
    role: u.role,
    school: u.school ?? u.schoolRequest ?? '',
    studentCode: u.studentCode ?? undefined,
    department: u.department ?? undefined,
    phone: u.phone ?? undefined,
    dailyGoalMinutes: 60,
    learnedTodayMinutes: 0,
  };
}

function mapClass(c: ApiClass, lessons: MockLesson[], role: UserRole): MockClass {
  const own = lessons.filter((l) => l.classId === c.id);
  return {
    id: c.id,
    code: c.code,
    name: c.name,
    subject: c.subject,
    semester: c.semester,
    lecturerId: c.lecturerId,
    lecturerName: c.lecturer?.fullName ?? '',
    studentCount: c._count?.enrollments ?? 0,
    lessonCount: own.length,
    completedLessons: own.filter((l) => l.status === 'completed').length,
    scheduleText: c.scheduleText || 'Chưa có lịch học',
    room: c.room || 'Chưa có phòng',
    status: c.archived ? 'archived' : 'active',
    enrollmentStatus: role === 'student' ? 'joined' : 'not_joined',
    coverColor: classColor(c.id),
  };
}

function mapLesson(l: ApiLesson, classId: string, role: UserRole): MockLesson {
  const p = l.progress?.[0];
  const future = l.publishAt && new Date(l.publishAt).getTime() > Date.now();
  let status: MockLesson['status'] = 'unlocked';
  if (role === 'lecturer') status = !l.publishAt || future ? 'locked' : 'unlocked';
  else if (p?.completed) status = 'completed';
  else if (p) status = 'in_progress';
  return {
    id: l.id,
    classId,
    chapterTitle: l.chapter?.title ?? 'Chưa phân chương',
    order: l.order,
    title: l.title,
    type: l.kind,
    durationSeconds: Math.max(p?.seconds ?? 0, 600),
    status,
    unlockAtLabel: !l.publishAt ? 'Bản nháp' : future ? `${hhmm(l.publishAt)} ngày ${ddmmyyyy(l.publishAt).slice(0, 5)}` : undefined,
  };
}

function mapNote(n: ApiNote): MockLessonNote {
  return {
    id: n.id,
    lessonId: n.lessonId,
    timestampLabel: secondsLabel(n.seconds),
    content: n.content,
    updatedAt: ddmmyyyy(n.updatedAt),
  };
}

function mapAnnouncement(a: ApiAnnouncement): MockAnnouncement {
  const cls = ctx.classes.get(a.classId);
  const scheduled = new Date(a.publishAt).getTime() > Date.now();
  return {
    id: a.id,
    classId: a.classId,
    authorName: cls?.lecturer.fullName ?? 'Giảng viên',
    authorRole: 'lecturer',
    title: a.title,
    content: a.content,
    createdAt: scheduled ? `Hẹn giờ · ${hhmm(a.publishAt)} ${ddmmyyyy(a.publishAt)}` : whenLabel(a.publishAt),
    pinned: a.pinned,
    comments: (a.comments ?? []).map((c) => ({
      id: c.id,
      authorName: c.author.fullName,
      content: c.content,
      createdAt: whenLabel(c.createdAt),
    })),
  };
}

function mapAssignment(a: ApiAssignment, role: UserRole, detail?: ApiAssignmentDetail): MockAssignment {
  const cls = ctx.classes.get(a.classId);
  const due = new Date(a.dueAt).getTime();
  const lecturerStatus: MockAssignment['status'] = due < Date.now() ? 'overdue' : 'todo';
  const grade = detail?.submissions?.[0]?.grades?.[0];
  return {
    id: a.id,
    classId: a.classId,
    className: a.className ?? cls?.name ?? '',
    title: a.published || role === 'student' ? a.title : `${a.title} (chưa công bố)`,
    type: a.kind,
    dueDateLabel: `${hhmm(a.dueAt)} · ${ddmmyyyy(a.dueAt)}`,
    status: role === 'student' ? (a.status ?? 'todo') : lecturerStatus,
    score: a.score ?? undefined,
    maxScore: 10,
    feedback: grade?.feedback || undefined,
    submittedCount: detail?.submittedCount ?? 0,
    totalStudents: cls?._count?.enrollments ?? 0,
  };
}

function mapLeave(
  l: ApiLeave,
  meetingStart: string,
  cls: { id: string; name: string },
  studentName: string
): MockLeaveRequest {
  const status = (['pending', 'approved', 'rejected', 'cancelled'] as const).includes(
    l.status as MockLeaveRequest['status']
  )
    ? (l.status as MockLeaveRequest['status'])
    : 'pending';
  const at = l.submittedAt ?? l.updatedAt;
  return {
    id: l.id,
    classId: cls.id,
    className: cls.name,
    studentId: l.studentId,
    studentName,
    sessionDate: ddmmyyyy(meetingStart),
    reason: l.reason,
    status,
    createdAt: `${ddmmyyyy(at)} · ${hhmm(at)}`,
  };
}

function mapConversation(c: ApiConversation, thread: ApiThread | null, me: MockUser): MockConversation {
  const messages = (thread?.messages ?? []).filter((m) => !m.deleted);
  const latest = thread?.messages.at(-1);
  if (latest) ctx.latestSeq.set(c.id, latest.seq);
  const peer = messages.find((m) => m.senderId !== me.id)?.sender;
  const cls = thread ? ctx.classes.get(thread.classId) : undefined;
  const pinned = [...messages].reverse().find((m) => m.pinned);
  const unread = c.unreadCount ?? 0;
  for (const m of messages) ctx.messageText.set(m.id, m.content);
  const studentPeer = me.role === 'lecturer' ? peer : undefined;
  return {
    id: c.id,
    classId: thread?.classId,
    type: c.group ? 'group' : 'direct',
    participantIds: [me.id, ...(peer ? [peer.id] : []), ...(cls && !c.group ? [cls.lecturerId] : [])].filter(
      (v, i, all) => all.indexOf(v) === i
    ),
    title: c.group && cls ? classLabel(cls) : c.title,
    studentId: c.group ? undefined : me.role === 'student' ? me.id : studentPeer?.id,
    studentName: c.group ? undefined : me.role === 'student' ? me.fullName : (studentPeer?.fullName ?? c.title),
    lecturerName: cls?.lecturer.fullName,
    initials: c.group && cls ? (cls.courseCode || cls.code).slice(0, 2).toUpperCase() : initialsOf(c.title),
    subtitle: c.group && cls ? `${cls._count?.enrollments ?? 0} sinh viên · ${cls.lecturer.fullName}` : (c.className ?? ''),
    unreadForStudent: me.role === 'student' ? unread : 0,
    unreadForLecturer: me.role === 'lecturer' ? unread : 0,
    chatDisabled: c.group ? Boolean(thread?.disabled) : undefined,
    pinnedTitle: pinned ? 'Đã ghim' : undefined,
    pinnedContent: pinned?.content,
    messages: messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.sender.fullName,
      content: m.content,
      time: whenLabel(m.createdAt).replace(/^Hôm nay · /, ''),
      // Seen only once another member's read position has reached this message.
      seen: m.senderId === me.id && (thread?.readCursor ?? 0) >= m.seq,
    })),
  };
}

function mapQuestion(q: ApiQuestion, lesson: MockLesson): MockQaQuestion {
  const cls = ctx.classes.get(lesson.classId);
  const [first, ...rest] = q.content.split('\n');
  return {
    id: q.id,
    lessonTitle: lesson.title,
    classLabel: cls ? classLabel(cls) : '',
    authorName: q.author.fullName,
    initials: initialsOf(q.author.fullName),
    title: first.length > 120 ? `${first.slice(0, 117)}…` : first,
    content: rest.join('\n').trim() || q.content,
    createdAt: whenLabel(q.createdAt),
    answers: q.answers.map((a) => ({
      id: a.id,
      authorName: a.author.fullName,
      authorRole: a.author.id === cls?.lecturerId ? 'lecturer' : 'student',
      initials: initialsOf(a.author.fullName),
      content: a.content,
      createdAt: `${ddmmyyyy(a.createdAt)} · ${hhmm(a.createdAt)}`,
      helpfulCount: a._count?.votes ?? 0,
      isHelpful: Boolean(a.votes?.length),
      isCorrect: a.accepted,
    })),
  };
}

function mapCalendar(item: { id: string; classId: string | null; title: string; startsAt: string; endsAt: string; agenda?: string | null }, me: MockUser): MockCalendarEvent {
  const cls = item.classId ? ctx.classes.get(item.classId) : undefined;
  const start = vn(item.startsAt);
  const minutes = Math.round((new Date(item.endsAt).getTime() - new Date(item.startsAt).getTime()) / 60_000);
  return {
    id: item.id,
    classId: item.classId ?? '',
    lecturerId: cls?.lecturerId ?? me.id,
    day: start.getUTCDate(),
    month: start.getUTCMonth() + 1,
    year: start.getUTCFullYear(),
    dayLabel: `${WEEKDAYS[start.getUTCDay()]}, ${ddmmyyyy(item.startsAt)}`,
    classCode: cls ? cls.courseCode || cls.code : 'Cá nhân',
    classLabel: cls ? classLabel(cls) : 'Lịch cá nhân',
    title: item.title,
    startTime: hhmm(item.startsAt),
    endTime: hhmm(item.endsAt),
    durationLabel: `${minutes} phút`,
    location: cls?.room || '',
    description: item.agenda ?? '',
    dotColor: cls ? classColor(cls.id) : '#64748b',
  };
}

function mapNotification(n: ApiNotification, role: UserRole): MockNotification {
  const category: MockNotification['category'] = /grade/.test(n.event)
    ? 'grade'
    : n.path.startsWith('/assignments')
      ? 'assignment'
      : n.path.startsWith('/lessons') || n.path.startsWith('/class') || n.path.startsWith('/chat')
        ? 'class'
        : 'system';
  const tag = n.title.match(/^\[([^\]]+)\]\s*/);
  return {
    id: n.id,
    targetRole: role,
    title: tag ? n.title.slice(tag[0].length) : n.title,
    body: tag ? `Lớp ${tag[1]}` : 'Nhấn để xem chi tiết',
    time: relativeLabel(n.createdAt),
    read: n.read,
    category,
  };
}

// ---------------------------------------------------------------------------
// Loaders. Each loader refreshes one slice of the store.

async function loadClasses(me: MockUser) {
  const classes = await api.get<ApiClass[]>('/classes');
  ctx.classes = new Map(classes.map((c) => [c.id, c]));
  return classes;
}

async function loadLessons(me: MockUser, classIds = [...ctx.classes.keys()]) {
  const lists = await pool(classIds, 4, (id) => api.get<ApiLesson[]>(`/classes/${id}/lessons`).then((rows) => rowsOf(rows)));
  const fresh = lists.flatMap((rows, i) => rows.map((l) => mapLesson(l, classIds[i], me.role)));
  for (const l of fresh) ctx.lessonTitles.set(l.title, { id: l.id, classId: l.classId });
  const keep = db().lessons.filter((l) => !classIds.includes(l.classId));
  const lessons = [...keep, ...fresh].sort((a, b) => a.order - b.order);
  setDb({
    lessons,
    classes: [...ctx.classes.values()].map((c) => mapClass(c, lessons, me.role)),
  });
  return lists.flatMap((rows) => rows);
}

async function loadAnnouncements(classIds = [...ctx.classes.keys()]) {
  const lists = await pool(classIds, 4, (id) => api.get<ApiAnnouncement[]>(`/classes/${id}/announcements`).then(rowsOf));
  const withComments = await pool(lists.flat(), 4, (a) =>
    a._count?.comments ? api.get<ApiAnnouncement>(`/announcements/${a.id}`).then((d) => ({ ...a, comments: d.comments })) : Promise.resolve(a)
  );
  const keep = db().announcements.filter((a) => !classIds.includes(a.classId));
  setDb({ announcements: [...withComments.map(mapAnnouncement), ...keep] });
}

async function loadAnnouncement(id: string) {
  const a = await api.get<ApiAnnouncement>(`/announcements/${id}`);
  setDb({ announcements: db().announcements.map((x) => (x.id === id ? mapAnnouncement(a) : x)) });
}

async function loadAssignments(me: MockUser) {
  const rows = rowsOf(await api.get<ApiAssignment[]>('/assignments'));
  // Lecturers need submission counts; students need feedback for graded essays.
  const details = await pool(rows, 4, (a) =>
    me.role === 'lecturer' || (a.kind === 'essay' && a.status === 'graded')
      ? api.get<ApiAssignmentDetail>(`/assignments/${a.id}`).catch(() => undefined)
      : Promise.resolve(undefined)
  );
  setDb({ assignments: rows.map((a, i) => mapAssignment(a, me.role, details[i])) });
}

async function loadSessionsAndLeaves(me: MockUser) {
  const ids = [...ctx.classes.keys()];
  const lists = await pool(ids, 4, (id) => api.get<ApiSession[]>(`/classes/${id}/sessions?take=100`).then(rowsOf));
  ctx.sessions = new Map(ids.map((id, i) => [id, lists[i]]));
  let leaves: MockLeaveRequest[];
  if (me.role === 'lecturer') {
    const [pending, processed] = await Promise.all([
      api.get<{ rows: ApiLecturerLeave[] }>('/leave-requests?take=100'),
      api.get<{ rows: ApiLecturerLeave[] }>('/leave-requests?processed=true&take=100'),
    ]);
    leaves = [...pending.rows, ...processed.rows].map((l) =>
      mapLeave(l, l.meeting.startsAt, l.meeting.class, l.student.fullName)
    );
  } else {
    leaves = lists.flatMap((sessions, i) => {
      const cls = ctx.classes.get(ids[i])!;
      return sessions.flatMap((s) =>
        (s.leaves ?? [])
          .filter((l) => l.status !== 'draft')
          .map((l) => mapLeave(l, s.startsAt, cls, me.fullName))
      );
    });
  }
  setDb({ leaveRequests: leaves });
}

async function loadCalendar(me: MockUser) {
  // The API serves at most 62 days per request: read four 60-day windows (-120 … +120 days).
  const windows = [-120, -60, 0, 60].map((offset) => [
    new Date(Date.now() + offset * 86400_000).toISOString(),
    new Date(Date.now() + (offset + 60) * 86400_000).toISOString(),
  ]);
  const chunks = await pool(windows, 2, ([from, to]) =>
    api.get<ApiEvent[]>(`/events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&take=100`).then(rowsOf)
  );
  const events = [...new Map(chunks.flat().map((e) => [e.id, e])).values()];
  const meetings = [...ctx.sessions.values()].flat();
  // Class meetings come from sessions; skip events that mirror a meeting of the same class and time.
  const extra = events.filter(
    (e) => !meetings.some((m) => m.classId === e.classId && m.startsAt === e.startsAt)
  );
  ctx.eventIds = new Set(extra.map((e) => e.id));
  setDb({
    calendarEvents: [...meetings, ...extra]
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((item) => mapCalendar(item, me)),
  });
}

async function loadConversations(me: MockUser, only?: string) {
  const list = rowsOf(await api.get<ApiConversation[]>('/conversations?take=100'));
  const targets = only ? list.filter((c) => c.id === only) : list;
  const threads = await pool(targets, 4, (c) =>
    api.get<ApiThread>(`/conversations/${c.id}/messages`).catch(() => null)
  );
  const mapped = new Map(targets.map((c, i) => [c.id, mapConversation(c, threads[i], me)]));
  const existing = new Map(db().conversations.map((c) => [c.id, c]));
  setDb({
    conversations: list
      .map((c) => {
        const updated = mapped.get(c.id);
        const old = existing.get(c.id);
        if (updated) return updated;
        if (!old) return null;
        const unread = c.unreadCount ?? 0;
        return { ...old, unreadForStudent: me.role === 'student' ? unread : 0, unreadForLecturer: me.role === 'lecturer' ? unread : 0 };
      })
      .filter((c): c is MockConversation => Boolean(c)),
  });
}

async function loadQuestions(lessonIds?: string[]) {
  const lessons = db().lessons.filter((l) => (lessonIds ? lessonIds.includes(l.id) : l.status !== 'locked'));
  const lists = await pool(lessons, 4, (l) => api.get<ApiQuestion[]>(`/lessons/${l.id}/questions`).then(rowsOf).catch(() => []));
  const fresh = lists.flatMap((qs, i) => qs.map((q) => mapQuestion(q, lessons[i])));
  const replaced = new Set(lessons.map((l) => l.title));
  const keep = db().qaQuestions.filter((q) => !replaced.has(q.lessonTitle));
  setDb({ qaQuestions: [...fresh, ...keep].sort((a, b) => (a.id < b.id ? 1 : -1)) });
}

async function loadNotes(me: MockUser, lessonIds?: string[]) {
  if (me.role !== 'student') return;
  // Notes only exist on lessons the student has opened, so skip untouched lessons.
  const lessons = db().lessons.filter((l) => (lessonIds ? lessonIds.includes(l.id) : l.status === 'completed' || l.status === 'in_progress'));
  const details = await pool(lessons, 4, (l) => api.get<{ notes?: ApiNote[] }>(`/lessons/${l.id}`).catch(() => ({ notes: [] })));
  const fresh = details.flatMap((d) => (d.notes ?? []).map(mapNote));
  const ids = new Set(lessons.map((l) => l.id));
  setDb({ notes: [...fresh, ...db().notes.filter((n) => !ids.has(n.lessonId))] });
}

async function loadNotifications(me: MockUser) {
  const rows = rowsOf(await api.get<ApiNotification[]>('/notifications?take=100'));
  setDb({ notifications: rows.map((n) => mapNotification(n, me.role)) });
}

// ---------------------------------------------------------------------------
// Full sync

let syncing: Promise<void> | null = null;

export function emptySnapshot(): MockDbSnapshot {
  return {
    users: [],
    schools: [],
    classes: [],
    announcements: [],
    lessons: [],
    notes: [],
    assignments: [],
    leaveRequests: [],
    conversations: [],
    qaQuestions: [],
    calendarEvents: [],
    notifications: [],
  };
}

/** Loads everything the screens show for the signed-in user. */
export function syncRemoteDb() {
  syncing ??= (async () => {
    try {
      const me = mapMe(await api.get<ApiMe>('/auth/me'));
      ctx.me = me;
      setDb({ users: [me] });
      await loadClasses(me);
      await Promise.all([
        loadLessons(me),
        loadAssignments(me),
        loadNotifications(me),
        loadSessionsAndLeaves(me).then(() => loadCalendar(me)),
      ]);
      // Secondary data: loaded after the main screens have something to show.
      await loadConversations(me);
      await loadAnnouncements();
      await loadNotes(me);
      await loadQuestions();
    } catch (err) {
      if (!(err instanceof HttpClientError && err.status === 401)) report(err, 'Không tải được dữ liệu từ máy chủ.');
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

export function clearRemoteDb() {
  ctx.me = null;
  ctx.classes.clear();
  ctx.sessions.clear();
  ctx.lessonTitles.clear();
  ctx.latestSeq.clear();
  readSent.clear();
  setDb(emptySnapshot());
}

// ---------------------------------------------------------------------------
// Write actions

const run = (work: () => Promise<unknown>, fallback: string, revert?: () => Promise<unknown>) => {
  void work().catch(async (err) => {
    report(err, fallback);
    if (revert) await revert().catch(() => undefined);
  });
};
const meOrThrow = () => {
  if (!ctx.me) throw new HttpClientError({ status: 401, message: 'Vui lòng đăng nhập lại.' });
  return ctx.me;
};
const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

let installed = false;

// Highest seq already sent to POST /conversations/:id/read, per conversation.
const readSent = new Map<string, number>();

export function installRemoteActions() {
  if (installed) return;
  installed = true;
  const local = useMockDbStore.getState();

  useMockDbStore.setState({
    ...emptySnapshot(),

    resetDb: () => clearRemoteDb(),

    joinClassByCode: async (code) => {
      const normalized = code.trim().toUpperCase();
      try {
        const enrollment = await api.post<{ classId: string; status: string }>('/classes/join', { code: normalized });
        const me = meOrThrow();
        await loadClasses(me);
        await loadLessons(me);
        void syncRemoteDb();
        const cls = db().classes.find((c) => c.id === enrollment.classId);
        if (enrollment.status === 'active') return { status: 'joined' as const, cls };
        return { status: 'pending' as const, cls };
      } catch (err) {
        if (err instanceof HttpClientError && (err.status === 404 || err.status === 400)) return { status: 'not_found' as const };
        throw err;
      }
    },

    leaveClass: (classId) => {
      local.leaveClass(classId);
      run(
        async () => {
          await api.post(`/classes/${classId}/leave`, {});
          await syncRemoteDb();
        },
        'Không rời lớp được.',
        syncRemoteDb
      );
    },

    createClass: async ({ name, subject, semester, room, scheduleText }) => {
      const me = meOrThrow();
      const created = await api.post<ApiClass>('/classes', {
        name: name.trim(),
        subject: subject.trim(),
        semester: semester.trim(),
        room: room?.trim() || undefined,
        scheduleText: scheduleText?.trim() || undefined,
      });
      ctx.classes.set(created.id, created);
      const mapped = mapClass(created, db().lessons, me.role);
      setDb({ classes: [mapped, ...db().classes.filter((c) => c.id !== created.id)] });
      return mapped;
    },

    updateClass: (classId, patch) => {
      local.updateClass(classId, patch);
      const body: Record<string, string> = {};
      if (patch.name) body.name = patch.name;
      if (patch.subject) body.subject = patch.subject;
      if (patch.room !== undefined) body.room = patch.room;
      if (patch.scheduleText !== undefined) body.scheduleText = patch.scheduleText;
      run(
        async () => {
          const saved = await api.patch<ApiClass>(`/classes/${classId}`, body);
          ctx.classes.set(classId, { ...ctx.classes.get(classId)!, ...saved });
        },
        'Không lưu được thông tin lớp.',
        () => loadClasses(meOrThrow()).then(() => loadLessons(meOrThrow()))
      );
    },

    archiveClass: (classId) => {
      local.archiveClass(classId);
      run(() => api.patch(`/classes/${classId}`, { archived: true }), 'Không lưu trữ được lớp.', syncRemoteDb);
    },

    createAnnouncement: (classId, _authorName, title, content, scheduled, pinned) => {
      local.createAnnouncement(classId, _authorName, title, content, scheduled, pinned);
      const publishAt = scheduled ? parseDateLabel(scheduled, '08:00') : null;
      run(
        async () => {
          await api.post(`/classes/${classId}/announcements`, {
            title: title.trim(),
            content: content.trim(),
            pinned: Boolean(pinned),
            ...(publishAt && new Date(publishAt).getTime() > Date.now() ? { publishAt } : {}),
          });
          await loadAnnouncements([classId]);
        },
        'Không đăng được thông báo.',
        () => loadAnnouncements([classId])
      );
    },

    addComment: (announcementId, authorName, content) => {
      local.addComment(announcementId, authorName, content);
      run(
        async () => {
          await api.post(`/announcements/${announcementId}/comments`, { content: content.trim() });
          await loadAnnouncement(announcementId);
        },
        'Không gửi được bình luận.',
        () => loadAnnouncement(announcementId)
      );
    },

    createLesson: ({ classId, chapterTitle, title, type, scheduledLabel }) => {
      local.createLesson({ classId, chapterTitle, title, type, scheduledLabel });
      const order = db().lessons.filter((l) => l.classId === classId).length;
      const scheduledAt = scheduledLabel ? parseDateLabel(scheduledLabel, '08:00') : null;
      run(
        async () => {
          await api.post(`/classes/${classId}/lessons`, {
            title: title.trim(),
            chapter: chapterTitle.trim() || 'Chương mới',
            order: Math.max(1, order),
            kind: type,
            content: title.trim(),
            publishAt: scheduledAt ?? new Date().toISOString(),
          });
          await loadLessons(meOrThrow(), [classId]);
        },
        'Không tạo được bài học.',
        () => loadLessons(meOrThrow(), [classId])
      );
    },

    completeLesson: (lessonId) => {
      local.completeLesson(lessonId);
      const lesson = db().lessons.find((l) => l.id === lessonId);
      run(
        async () => {
          await api.post(`/lessons/${lessonId}/progress`, { completed: true });
          if (lesson) await loadLessons(meOrThrow(), [lesson.classId]);
        },
        'Không lưu được tiến độ học.'
      );
    },

    // Offline downloads stay on the device.
    toggleLessonDownload: local.toggleLessonDownload,

    submitAssignment: (assignmentId, submissionText, score) => {
      local.submitAssignment(assignmentId, submissionText, score);
      const work = db().assignments.find((a) => a.id === assignmentId);
      // Quiz screens still use built-in questions, so quiz results stay local for now.
      if (work?.type !== 'essay') return;
      run(
        async () => {
          await api.post(`/assignments/${assignmentId}/submissions`, {
            content: submissionText?.trim() || 'Bài nộp từ ứng dụng Nét Học.',
            requestId: uuid(),
          });
          await loadAssignments(meOrThrow());
        },
        'Không nộp được bài.',
        () => loadAssignments(meOrThrow())
      );
    },

    createAssignment: (input) => {
      const created = local.createAssignment(input);
      // Quizzes need questions from the quiz editor; only essays are created on the server here.
      if (input.type !== 'essay') return created;
      const dueAt = parseDateLabel(input.dueDateLabel) ?? new Date(Date.now() + 7 * 86400_000).toISOString();
      run(
        async () => {
          await api.post(`/classes/${input.classId}/assignments`, {
            title: input.title.trim(),
            instructions: input.title.trim(),
            kind: 'essay',
            opensAt: new Date().toISOString(),
            dueAt,
            published: true,
          });
          await loadAssignments(meOrThrow());
        },
        'Không tạo được bài tập.',
        () => loadAssignments(meOrThrow())
      );
      return created;
    },

    addOrUpdateNote: (lessonId, timestampLabel, content, noteId) => {
      local.addOrUpdateNote(lessonId, timestampLabel, content, noteId);
      const body = { content: content.trim(), seconds: labelSeconds(timestampLabel) };
      run(
        async () => {
          if (noteId && !noteId.startsWith('note-')) await api.patch(`/notes/${noteId}`, body);
          else await api.post(`/lessons/${lessonId}/notes`, body);
          await loadNotes(meOrThrow(), [lessonId]);
        },
        'Không lưu được ghi chú.',
        () => loadNotes(meOrThrow(), [lessonId])
      );
    },

    deleteNote: (noteId) => {
      const note = db().notes.find((n) => n.id === noteId);
      local.deleteNote(noteId);
      if (noteId.startsWith('note-')) return;
      run(
        () => api.delete(`/notes/${noteId}`),
        'Không xoá được ghi chú.',
        () => (note ? loadNotes(meOrThrow(), [note.lessonId]) : Promise.resolve())
      );
    },

    submitLeaveRequest: (req) => {
      const created = local.submitLeaveRequest(req);
      const sessions = ctx.sessions.get(req.classId) ?? [];
      const target = parseDateLabel(req.sessionDate, '12:00');
      const upcoming = sessions
        .filter((s) => new Date(s.endsAt).getTime() > Date.now())
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      const meeting =
        (target && sessions.find((s) => sameVnDay(s.startsAt, target))) ?? upcoming[0];
      if (!meeting) {
        useToastStore.getState().show('Lớp này chưa có buổi học nào để xin nghỉ.', 'warning');
        setDb({ leaveRequests: db().leaveRequests.filter((l) => l.id !== created.id) });
        return created;
      }
      run(
        async () => {
          await api.post(`/sessions/${meeting.id}/leave`, { reason: req.reason.trim() });
          await loadSessionsAndLeaves(meOrThrow());
        },
        'Không gửi được đơn xin nghỉ.',
        () => loadSessionsAndLeaves(meOrThrow())
      );
      return created;
    },

    updateLeaveStatus: (leaveId, status) => {
      local.updateLeaveStatus(leaveId, status);
      run(
        async () => {
          await api.post(`/leave/${leaveId}`, { status });
          await loadSessionsAndLeaves(meOrThrow());
        },
        'Không cập nhật được đơn xin nghỉ.',
        () => loadSessionsAndLeaves(meOrThrow())
      );
    },

    sendMessage: (conversationId, senderId, senderName, content, options) => {
      local.sendMessage(conversationId, senderId, senderName, content, options);
      if (options?.failed) return;
      const text = options?.attachmentName ?? content;
      run(
        async () => {
          await api.post(`/conversations/${conversationId}/messages`, { content: text.trim(), clientMessageId: uuid() });
          await loadConversations(meOrThrow(), conversationId);
        },
        'Không gửi được tin nhắn.',
        () => loadConversations(meOrThrow(), conversationId)
      );
    },

    retryMessage: (conversationId, messageId) => {
      const msg = db()
        .conversations.find((c) => c.id === conversationId)
        ?.messages.find((m) => m.id === messageId);
      local.retryMessage(conversationId, messageId);
      if (!msg) return;
      run(
        async () => {
          await api.post(`/conversations/${conversationId}/messages`, { content: msg.content, clientMessageId: uuid() });
          await loadConversations(meOrThrow(), conversationId);
        },
        'Gửi lại tin nhắn không thành công.',
        () => loadConversations(meOrThrow(), conversationId)
      );
    },

    deleteMessage: (conversationId, messageId) => {
      local.deleteMessage(conversationId, messageId);
      if (messageId.startsWith('msg-')) return;
      run(() => api.delete(`/messages/${messageId}`), 'Không xoá được tin nhắn.', () =>
        loadConversations(meOrThrow(), conversationId)
      );
    },

    markConversationRead: (conversationId, role) => {
      local.markConversationRead(conversationId, role);
      const seq = ctx.latestSeq.get(conversationId);
      // Only tell the API when there is something new to mark (the chat screen calls this on every refresh).
      if (!seq || (readSent.get(conversationId) ?? 0) >= seq) return;
      readSent.set(conversationId, seq);
      run(() => api.post(`/conversations/${conversationId}/read`, { seq }), 'Không cập nhật được trạng thái đã đọc.');
    },

    toggleGroupChatDisabled: (conversationId) => {
      local.toggleGroupChatDisabled(conversationId);
      const conv = db().conversations.find((c) => c.id === conversationId);
      if (!conv?.classId) return;
      run(
        () => api.patch(`/classes/${conv.classId}`, { chatDisabled: Boolean(conv.chatDisabled) }),
        'Không đổi được cài đặt trò chuyện.',
        () => loadConversations(meOrThrow(), conversationId)
      );
    },

    pinGroupMessage: (conversationId, title, content) => {
      local.pinGroupMessage(conversationId, title, content);
      const conv = db().conversations.find((c) => c.id === conversationId);
      const target = [...(conv?.messages ?? [])].reverse().find((m) => m.content === content && !m.id.startsWith('msg-'));
      if (!target) return;
      run(() => api.post(`/messages/${target.id}/pin`, {}), 'Không ghim được tin nhắn.', () =>
        loadConversations(meOrThrow(), conversationId)
      );
    },

    addQaQuestion: (input) => {
      const created = local.addQaQuestion(input);
      const lesson = ctx.lessonTitles.get(input.lessonTitle) ??
        [...ctx.lessonTitles.entries()].find(([t]) => input.lessonTitle.includes(t))?.[1];
      if (!lesson) {
        useToastStore.getState().show('Không tìm thấy bài học để gửi câu hỏi.', 'warning');
        return created;
      }
      run(
        async () => {
          await api.post(`/lessons/${lesson.id}/questions`, {
            content: `${input.title.trim()}\n${input.content.trim()}`.trim(),
          });
          setDb({ qaQuestions: db().qaQuestions.filter((q) => q.id !== created.id) });
          await loadQuestions([lesson.id]);
        },
        'Không gửi được câu hỏi.',
        () => loadQuestions([lesson.id])
      );
      return created;
    },

    addQaAnswer: (questionId, input) => {
      local.addQaAnswer(questionId, input);
      const lessonIds = () => {
        const q = db().qaQuestions.find((x) => x.id === questionId);
        const lesson = q ? ctx.lessonTitles.get(q.lessonTitle) : undefined;
        return lesson ? [lesson.id] : undefined;
      };
      run(
        async () => {
          await api.post(`/questions/${questionId}/answers`, { content: input.content.trim() });
          await loadQuestions(lessonIds());
        },
        'Không gửi được câu trả lời.',
        () => loadQuestions(lessonIds())
      );
    },

    toggleQaAnswerHelpful: (questionId, answerId) => {
      local.toggleQaAnswerHelpful(questionId, answerId);
      run(() => api.post(`/answers/${answerId}/vote`, {}), 'Không cập nhật được bình chọn.');
    },

    markQaAnswerCorrect: (questionId, answerId) => {
      local.markQaAnswerCorrect(questionId, answerId);
      run(() => api.post(`/answers/${answerId}/accept`, {}), 'Không đánh dấu được câu trả lời.');
    },

    addCalendarEvent: (event) => {
      const created = local.addCalendarEvent(event);
      const startsAt = vnInstant(event.day, event.month, event.year, event.startTime);
      const endsAt = vnInstant(event.day, event.month, event.year, event.endTime);
      const me = ctx.me;
      const classId = me?.role === 'lecturer' && ctx.classes.has(event.classId) ? event.classId : undefined;
      run(
        async () => {
          await api.post('/events', { title: event.title.trim(), startsAt, endsAt, ...(classId ? { classId } : {}) });
          await loadCalendar(meOrThrow());
        },
        'Không tạo được lịch.',
        () => loadCalendar(meOrThrow())
      );
      return created;
    },

    updateCalendarEvent: (eventId, patch) => {
      local.updateCalendarEvent(eventId, patch);
      if (!ctx.eventIds.has(eventId)) return;
      const e = db().calendarEvents.find((x) => x.id === eventId);
      if (!e) return;
      run(
        async () => {
          await api.patch(`/events/${eventId}`, {
            title: e.title,
            startsAt: vnInstant(e.day, e.month, e.year, e.startTime),
            endsAt: vnInstant(e.day, e.month, e.year, e.endTime),
          });
          await loadCalendar(meOrThrow());
        },
        'Không cập nhật được lịch.',
        () => loadCalendar(meOrThrow())
      );
    },

    markAllNotificationsRead: (role) => {
      local.markAllNotificationsRead(role);
      run(() => api.post('/notifications/all/read', {}), 'Không cập nhật được thông báo.');
    },
  });
}

/** Reloads one conversation (new messages, read receipts) while its chat screen is open. */
export async function refreshConversation(conversationId: string) {
  if (ctx.me) await loadConversations(ctx.me, conversationId);
}

/** Opens (or creates) the direct conversation with a class member and loads it into the store. */
export async function openDirectConversation(classId: string, peerId: string) {
  const conv = await api.post<{ id: string }>(`/classes/${classId}/conversations`, { peerId });
  if (ctx.me) await loadConversations(ctx.me);
  return conv.id;
}

/** Reloads the assignment list in the store (after creating or grading work). */
export async function refreshAssignments() {
  if (ctx.me) await loadAssignments(ctx.me);
}

/** Reloads lessons (and the class lesson counts that depend on them) after a lecturer publishes. */
export async function refreshLessons(classIds?: string[]) {
  if (ctx.me) await loadLessons(ctx.me, classIds);
}
