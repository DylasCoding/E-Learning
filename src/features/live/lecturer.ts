/** API-backed data for lecturer screens that used static fixtures. */
import { useCallback, useState } from 'react';

import {
  INITIAL_ATTENDANCE_HISTORY,
  INITIAL_CLASS_STUDENTS,
  INITIAL_LIBRARY_DOCUMENTS,
  INITIAL_LIBRARY_FOLDERS,
  type LibraryDocumentItem,
  type LibraryFolderItem,
  type AttendanceHistorySession,
  type AttendanceStatus,
  type LecturerStudentItem,
} from '@/features/lecturer/mockData';
import {
  INITIAL_AT_RISK_STUDENTS,
  INITIAL_GRADEBOOK_ROWS,
  INITIAL_LECTURER_ASSIGNMENTS,
  INITIAL_TRACKING_SUBMISSIONS,
  type AtRiskStudentItem,
  type LecturerAssignmentCard,
  type SubmissionStudentItem,
} from '@/features/lecturer/phase7MockData';
import { useMockDbStore, type MockClass } from '@/mocks/db';
import { api } from '@/services/api';

import { ddmm, ddmmyyyy, hhmm, initialsOf, rowsOf, scoreVi, SHORT_WEEKDAYS, vnMonth, vnParts, WEEKDAYS } from './format';
import { invalidateLive, useLive } from './useLive';

/**
 * Local edits on top of loaded data. Screens keep their optimistic updates; when the
 * source changes (a reload finished) the edits are dropped in favour of server data.
 */
export function useEditable<T>(source: T): [T, (update: (prev: T) => T) => void] {
  const [state, setState] = useState<{ base: T; value: T } | null>(null);
  const value = state && state.base === source ? state.value : source;
  const update = useCallback(
    (fn: (prev: T) => T) =>
      setState((prev) => ({ base: source, value: fn(prev && prev.base === source ? prev.value : source) })),
    [source]
  );
  return [value, update];
}

export interface ApiEnrollment {
  studentId: string;
  status: 'active' | 'pending' | 'invited';
  createdAt?: string;
  student: { id: string; fullName: string; studentCode?: string | null };
}
export interface ApiReportRow {
  student: { id: string; fullName: string };
  grades: {
    id: string;
    title: string;
    kind: 'essay' | 'quiz';
    gradedAt: string | null;
    submitted: boolean;
    score: number | null;
  }[];
  average: number | null;
  atRisk: boolean;
  counts: Record<AttendanceStatus, number>;
  completed: number;
  lessons: number;
}
export interface ApiReport {
  className: string;
  rows: ApiReportRow[];
  submitted: number;
  expected: number;
  distribution: number[];
}

export const loadReport = (classId: string) => api.get<ApiReport>(`/classes/${classId}/report?take=100`);

export function toStudentItem(
  e: ApiEnrollment,
  row: ApiReportRow | undefined,
  note = ''
): LecturerStudentItem {
  const c = row?.counts ?? { present: 0, absent: 0, late: 0, excused: 0 };
  const held = c.present + c.absent + c.late + c.excused;
  const attended = c.present + c.late;
  const grades = row?.grades ?? [];
  const submitted = grades.filter((g) => g.submitted).length;
  const average = row?.average ?? 0;
  return {
    id: e.student.id,
    name: e.student.fullName,
    studentCode: e.student.studentCode ?? '—',
    email: '',
    attendanceRate: held ? Math.round((attended / held) * 100) : 0,
    attendedSessions: attended,
    totalSessions: held,
    gpa: Math.round(average * 10) / 10,
    gpaNote: row?.atRisk ? 'Cần hỗ trợ' : average >= 8 ? 'Học tốt' : 'Ổn định',
    missingAssignments: grades.length - submitted,
    submittedCount: submitted,
    totalAssignments: grades.length,
    status: e.status === 'pending' ? 'pending' : 'active',
    requestedAt: e.status === 'pending' && e.createdAt ? `${ddmmyyyy(e.createdAt)} · ${hhmm(e.createdAt)}` : undefined,
    riskLevel: row?.atRisk ? 'warning' : 'normal',
    privateNote: note,
    recentSubmissions: grades.slice(0, 5).map((g) => ({
      id: g.id,
      title: g.title,
      status: g.score !== null ? ('graded' as const) : g.submitted ? ('submitted' as const) : ('missing' as const),
      score: g.score !== null ? `${g.score}/10` : undefined,
      date: g.gradedAt ? ddmmyyyy(g.gradedAt) : '—',
    })),
  };
}

/** Roster with attendance and grade figures (enrollments + class report). */
export function useClassStudents(classId: string | undefined) {
  return useLive<LecturerStudentItem[]>(
    classId ? `lecturer:students:${classId}` : null,
    async () => {
      const [active, pending, report] = await Promise.all([
        api.get<ApiEnrollment[]>(`/classes/${classId}/enrollments?take=100`).then(rowsOf),
        api.get<ApiEnrollment[]>(`/classes/${classId}/enrollments?status=pending&take=100`).then(rowsOf),
        loadReport(classId!),
      ]);
      const rows = new Map(report.rows.map((r) => [r.student.id, r]));
      return [...active, ...pending].map((e) => toStudentItem(e, rows.get(e.studentId)));
    },
    INITIAL_CLASS_STUDENTS,
    []
  );
}

/** Private teaching note for one student (lecturer only). */
export function useStudentNote(classId: string | undefined, studentId: string | undefined) {
  return useLive<string>(
    classId && studentId ? `lecturer:note:${classId}:${studentId}` : null,
    async () => (await api.get<{ note: string }>(`/classes/${classId}/enrollments/${studentId}`)).note ?? '',
    INITIAL_CLASS_STUDENTS.find((s) => s.id === studentId)?.privateNote ?? '',
    ''
  );
}

export async function saveStudentNote(classId: string, studentId: string, content: string) {
  await api.patch(`/classes/${classId}/enrollments/${studentId}/note`, { content: content.trim() });
  invalidateLive(`lecturer:note:${classId}:${studentId}`);
}

export async function decideEnrollment(classId: string, studentId: string, status: 'active' | 'rejected') {
  await api.post(`/classes/${classId}/decision`, { studentId, status });
  invalidateLive(`lecturer:students:${classId}`);
}

export async function removeStudent(classId: string, studentId: string) {
  await api.post(`/classes/${classId}/enrollments/${studentId}/remove`, {});
  invalidateLive(`lecturer:students:${classId}`);
}

interface ApiHistory {
  id: string;
  startsAt: string;
  endsAt: string;
  title: string;
  present?: number;
  absent?: number;
  late?: number;
  excused?: number;
}

/** Recent attendance by month: the current month and the two before it. */
export function useAttendanceHistory(classId: string | undefined) {
  return useLive<AttendanceHistorySession[]>(
    classId ? `lecturer:attendance-history:${classId}` : null,
    async () => {
      const months = [0, -1, -2].map((d) => vnMonth(d));
      const lists = await Promise.all(
        months.map((m) => api.get<ApiHistory[]>(`/classes/${classId}/attendance-history?month=${m}`).then(rowsOf))
      );
      const sessions = lists.flat().sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      return sessions.map((s, i) => {
        const p = vnParts(s.startsAt);
        const present = s.present ?? 0;
        const absent = s.absent ?? 0;
        const late = s.late ?? 0;
        const excused = s.excused ?? 0;
        return {
          id: s.id,
          orderLabel: String(i + 1).padStart(2, '0'),
          month: String(p.month),
          dateLabel: `${ddmm(s.startsAt)} · ${WEEKDAYS[p.weekday]}`,
          slotLabel: `${hhmm(s.startsAt)}–${hhmm(s.endsAt)} · ${present + absent + late + excused ? 'Đã lưu' : 'Chưa điểm danh'}`,
          topic: s.title,
          present,
          absent,
          late,
          excused,
          total: present + absent + late + excused,
        };
      });
    },
    INITIAL_ATTENDANCE_HISTORY,
    []
  );
}

export interface AttendanceSession {
  id: string;
  title: string;
  dateLabel: string;
  timeLabel: string;
  records: Record<string, AttendanceStatus>;
}
interface ApiSession {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  attendance?: { studentId: string; status: AttendanceStatus }[];
}

/** The class meeting to mark: today's, otherwise the most recent one that has started. */
export function useAttendanceSession(classId: string | undefined) {
  return useLive<AttendanceSession | null>(
    classId ? `lecturer:attendance-session:${classId}` : null,
    async () => {
      const sessions = rowsOf(await api.get<ApiSession[]>(`/classes/${classId}/sessions?take=100`));
      const now = Date.now();
      const started = sessions
        .filter((s) => new Date(s.startsAt).getTime() <= now + 12 * 3600_000)
        .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
      const s = started[0] ?? [...sessions].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
      if (!s) return null;
      const p = vnParts(s.startsAt);
      return {
        id: s.id,
        title: s.title,
        dateLabel: ddmmyyyy(s.startsAt),
        timeLabel: `${SHORT_WEEKDAYS[p.weekday]} · ${hhmm(s.startsAt)}`,
        records: Object.fromEntries((s.attendance ?? []).map((a) => [a.studentId, a.status])),
      };
    },
    null,
    null
  );
}

export async function saveAttendance(classId: string, sessionId: string, records: Record<string, AttendanceStatus>) {
  await api.post(`/sessions/${sessionId}/attendance`, {
    records: Object.entries(records).map(([studentId, status]) => ({ studentId, status })),
  });
  invalidateLive(`lecturer:attendance-session:${classId}`);
  invalidateLive(`lecturer:attendance-history:${classId}`);
  invalidateLive(`lecturer:students:${classId}`);
}

/** Raw class report (GET /classes/:id/report): per-student grades, attendance and risk. */
export function useClassReport(classId: string | undefined) {
  return useLive<ApiReport | null>(
    classId ? `lecturer:report:${classId}` : null,
    () => loadReport(classId!),
    null,
    null
  );
}

/** Polyline points for 0–10 scores on a 290×100 chart (6 at the bottom line, 10 at the top). */
export function scorePoints(scores: number[]) {
  if (!scores.length) return '';
  const step = scores.length > 1 ? 274 / (scores.length - 1) : 0;
  return scores
    .map((v, i) => {
      const y = 88 - ((Math.min(10, Math.max(6, v)) - 6) / 4) * 76;
      return `${Math.round(8 + i * step)},${Math.round(y)}`;
    })
    .join(' ');
}

// ---------------------------------------------------------------------------
// Submissions and grading

export type QueueItem = SubmissionStudentItem & {
  classId: string;
  dueAt: string;
  studentId: string;
  content?: string;
  link?: string | null;
};

interface ApiQueueRow {
  id: string;
  createdAt: string;
  student: { id: string; fullName: string; studentCode?: string | null };
  work: { id: string; title: string; dueAt: string; class: { id: string; name: string } };
}
interface ApiSubmission {
  id: string;
  studentId: string;
  content: string;
  link: string | null;
  createdAt: string;
  student: { id: string; fullName: string };
  grades: { score: number; feedback: string; state: 'draft' | 'published' | 'returned' }[];
  files?: { id: string; filename?: string | null; mime?: string | null; size?: number | null }[];
}
export interface ApiAssignmentDetail {
  id: string;
  classId: string;
  kind: 'essay' | 'quiz';
  title: string;
  dueAt: string;
  published: boolean;
  released: boolean;
  class: { name: string };
  submissions: ApiSubmission[];
  submittedCount: number;
  analysis?: { prompt: string; finished: number; correct: number }[];
  attempts?: {
    id: string;
    number: number;
    score: number | null;
    finishedAt: string | null;
    answers: string[][];
    questions: { prompt: string; type: string; options: string[]; key?: string[] }[];
    student: { id: string; fullName: string };
  }[];
}

/**
 * Classes from the synced store. Screens can mount before the first sync finishes,
 * so loaders wait for it (up to 8 s; a lecturer without classes gets an empty list).
 */
export async function classesReady(): Promise<MockClass[]> {
  const current = useMockDbStore.getState().classes;
  if (current.length) return current;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsubscribe();
      resolve(useMockDbStore.getState().classes);
    }, 8000);
    const unsubscribe = useMockDbStore.subscribe((state) => {
      if (!state.classes.length) return;
      clearTimeout(timer);
      unsubscribe();
      resolve(state.classes);
    });
  });
}
const classCodeOf = (classes: MockClass[], classId: string) => classes.find((c) => c.id === classId)?.code ?? '';

function fileInfo(s: Pick<ApiSubmission, 'files' | 'link'>) {
  const file = s.files?.[0];
  if (file) {
    const pdf = file.mime === 'application/pdf';
    return {
      fileType: pdf ? ('PDF' as const) : ('Ảnh' as const),
      fileName: file.filename ?? (pdf ? 'Bai_nop.pdf' : 'Anh_bai_nop'),
      fileSize: file.size ? `${(file.size / 1048576).toFixed(1).replace('.', ',')} MB` : '',
    };
  }
  return { fileType: 'Văn bản' as const, fileName: s.link ?? 'Nội dung văn bản', fileSize: '' };
}

/** Latest ungraded essay submissions in the lecturer's active classes. */
export function useGradingQueue() {
  return useLive<QueueItem[]>(
    'lecturer:grading-queue',
    async () => {
      const [res, classes] = await Promise.all([api.get<{ rows: ApiQueueRow[] }>('/grading-queue?take=100'), classesReady()]);
      return res.rows.map((r) => ({
        id: r.id,
        assignmentId: r.work.id,
        assignmentTitle: r.work.title,
        classCode: classCodeOf(classes, r.work.class.id),
        courseLabel: r.work.class.name,
        studentName: r.student.fullName,
        studentCode: r.student.studentCode ?? '—',
        studentId: r.student.id,
        initials: initialsOf(r.student.fullName),
        submittedAt: `${ddmm(r.createdAt)}, ${hhmm(r.createdAt)}`,
        fileType: 'Văn bản' as const,
        fileName: '',
        fileSize: '',
        status: new Date(r.createdAt) > new Date(r.work.dueAt) ? ('late' as const) : ('submitted' as const),
        classId: r.work.class.id,
        dueAt: r.work.dueAt,
      }));
    },
    INITIAL_TRACKING_SUBMISSIONS.map((s) => ({ ...s, classId: '', dueAt: '', studentId: s.id })),
    []
  );
}

export const loadAssignment = (id: string) => api.get<ApiAssignmentDetail>(`/assignments/${id}`);

export function useAssignmentDetail(assignmentId: string | undefined) {
  return useLive<ApiAssignmentDetail | null>(
    assignmentId ? `lecturer:assignment:${assignmentId}` : null,
    () => loadAssignment(assignmentId!),
    null,
    null
  );
}

/** Every active student of the class with their latest submission (or "missing"). */
export function useSubmissionTracking(assignmentId: string | undefined) {
  return useLive<QueueItem[]>(
    assignmentId ? `lecturer:tracking:${assignmentId}` : null,
    async () => {
      const [a, classes] = await Promise.all([loadAssignment(assignmentId!), classesReady()]);
      const roster = rowsOf(await api.get<ApiEnrollment[]>(`/classes/${a.classId}/enrollments?take=100`));
      const latest = new Map<string, ApiSubmission>();
      for (const s of a.submissions) if (!latest.has(s.studentId)) latest.set(s.studentId, s);
      return roster.map((e) => {
        const s = latest.get(e.studentId);
        const grade = s?.grades[0];
        const late = s ? new Date(s.createdAt) > new Date(a.dueAt) : false;
        const status: SubmissionStudentItem['status'] = !s
          ? 'missing'
          : grade?.state === 'returned'
            ? 'returned'
            : grade
              ? 'graded'
              : late
                ? 'late'
                : 'submitted';
        return {
          id: s?.id ?? `missing-${e.studentId}`,
          assignmentId: a.id,
          assignmentTitle: a.title,
          classCode: classCodeOf(classes, a.classId),
          courseLabel: a.class.name,
          studentName: e.student.fullName,
          studentCode: e.student.studentCode ?? '—',
          studentId: e.studentId,
          initials: initialsOf(e.student.fullName),
          submittedAt: s ? `${ddmm(s.createdAt)}, ${hhmm(s.createdAt)}` : 'Chưa nộp',
          ...(s ? fileInfo(s) : { fileType: 'Văn bản' as const, fileName: '', fileSize: '' }),
          status,
          score: grade?.score,
          feedback: grade?.feedback,
          classId: a.classId,
          dueAt: a.dueAt,
          content: s?.content,
          link: s?.link,
        };
      });
    },
    INITIAL_TRACKING_SUBMISSIONS.map((s) => ({
      ...s,
      classId: '',
      dueAt: '',
      studentId: s.id,
    })),
    []
  );
}

function invalidateGrading(assignmentId?: string) {
  invalidateLive('lecturer:grading-queue');
  if (assignmentId) {
    invalidateLive(`lecturer:tracking:${assignmentId}`);
    invalidateLive(`lecturer:assignment:${assignmentId}`);
  }
  invalidateLive('lecturer:assignments');
}

/** Saves a private (draft) grade. Students see it only after release. */
export async function gradeSubmission(submissionId: string, score: number, feedback: string, assignmentId?: string) {
  await api.post(`/submissions/${submissionId}/grade`, { score: Math.round(score * 10) / 10, feedback: feedback.trim() });
  invalidateGrading(assignmentId);
}

/** Publishes the latest draft grade, or returns the work for a redo. */
export async function releaseSubmission(submissionId: string, redo = false, assignmentId?: string) {
  await api.post(`/submissions/${submissionId}/release`, { redo });
  invalidateGrading(assignmentId);
}

export interface DraftGrade {
  id: string;
  name: string;
  score: number;
  assignmentId: string;
  assignmentTitle: string;
  classLabel: string;
}

/** Submissions whose latest grade is still a private draft (saved, not returned). */
export function useDraftGrades() {
  return useLive<DraftGrade[]>(
    'lecturer:draft-grades',
    async () => {
      const [classes, rows] = await Promise.all([
        classesReady(),
        api.get<{ id: string; kind: string }[]>('/assignments?take=100').then(rowsOf),
      ]);
      const essays = rows.filter((a) => a.kind === 'essay');
      const details = await Promise.all(essays.map((a) => loadAssignment(a.id).catch(() => null)));
      return details.flatMap((a) => {
        if (!a) return [];
        const seen = new Set<string>();
        return a.submissions.flatMap((s) => {
          if (seen.has(s.studentId)) return [];
          seen.add(s.studentId);
          const g = s.grades[0];
          return g?.state === 'draft'
            ? [{ id: s.id, name: s.student.fullName, score: g.score, assignmentId: a.id, assignmentTitle: a.title, classLabel: `${a.class.name} · ${classCodeOf(classes, a.classId)}` }]
            : [];
        });
      });
    },
    [
      { id: 'sub-ma', name: 'Nguyễn Minh Anh', score: 8.0, assignmentId: 'asg-1', assignmentTitle: 'Phác thảo chân dung người dùng', classLabel: 'Thiết kế UI/UX căn bản · UX01' },
      { id: 'sub-mp', name: 'Trần Mai Phương', score: 8.5, assignmentId: 'asg-1', assignmentTitle: 'Phác thảo chân dung người dùng', classLabel: 'Thiết kế UI/UX căn bản · UX01' },
      { id: 'sub-bn', name: 'Ngô Bảo Ngọc', score: 7.5, assignmentId: 'asg-1', assignmentTitle: 'Phác thảo chân dung người dùng', classLabel: 'Thiết kế UI/UX căn bản · UX01' },
      { id: 'sub-da', name: 'Lê Đức Anh', score: 7.0, assignmentId: 'asg-1', assignmentTitle: 'Phác thảo chân dung người dùng', classLabel: 'Thiết kế UI/UX căn bản · UX01' },
    ],
    []
  );
}

/** Re-saves the draft with the shared feedback, then releases it (or returns it for a redo). */
export async function returnGrades(items: DraftGrade[], feedback: string, redo: boolean) {
  for (const item of items) {
    await api.post(`/submissions/${item.id}/grade`, { score: item.score, feedback: feedback.trim() });
    await api.post(`/submissions/${item.id}/release`, { redo });
  }
  invalidateLive('lecturer:draft-grades');
  for (const id of new Set(items.map((i) => i.assignmentId))) invalidateGrading(id);
}

/** Assignment cards with submission, lateness and grading counts. */
export function useLecturerAssignments() {
  return useLive<LecturerAssignmentCard[]>(
    'lecturer:assignments',
    async () => {
      const rows = rowsOf(await api.get<{ id: string }[]>('/assignments?take=100'));
      const details = await Promise.all(rows.map((r) => loadAssignment(r.id).catch(() => null)));
      const classes = await classesReady();
      return details
        .filter((a): a is ApiAssignmentDetail => Boolean(a))
        .map((a) => {
          const cls = classes.find((c) => c.id === a.classId);
          const total = cls?.studentCount ?? 0;
          const latest = new Map<string, ApiSubmission>();
          for (const s of a.submissions) if (!latest.has(s.studentId)) latest.set(s.studentId, s);
          const subs = [...latest.values()];
          const quizTakers = new Set((a.attempts ?? []).filter((t) => t.finishedAt).map((t) => t.student.id));
          const submitted = a.kind === 'quiz' ? quizTakers.size : subs.length;
          const graded = a.kind === 'quiz' ? (a.released ? submitted : 0) : subs.filter((s) => s.grades.length).length;
          return {
            id: a.id,
            title: a.title,
            classCode: cls?.code ?? '',
            className: a.class.name,
            courseLabel: a.class.name,
            type: a.kind,
            status: !a.published ? 'draft' : new Date(a.dueAt).getTime() < Date.now() ? 'closed' : 'open',
            submittedCount: submitted,
            totalCount: total,
            unsubmittedCount: Math.max(0, total - submitted),
            lateCount: subs.filter((s) => new Date(s.createdAt) > new Date(a.dueAt)).length,
            pendingGradeCount: Math.max(0, submitted - graded),
            gradedCount: graded,
            dueLabel: `${hhmm(a.dueAt)} · ${ddmmyyyy(a.dueAt)}`,
            maxScore: 10,
            published: a.published,
          } satisfies LecturerAssignmentCard;
        });
    },
    INITIAL_LECTURER_ASSIGNMENTS,
    []
  );
}

export interface GradebookColumn {
  key: string;
  label: string;
  weight: string;
}
export type LiveGradebookRow = {
  id: string;
  studentName: string;
  studentCode: string;
  average: number | null;
  late?: Record<string, boolean>;
} & Record<string, unknown>;

const FIXTURE_COLUMNS: GradebookColumn[] = [
  { key: 'bt1', label: 'BT1', weight: '20%' },
  { key: 'bt2', label: 'BT2', weight: '30%' },
  { key: 'kt', label: 'KT', weight: '50%' },
];

/** One column per assignment in the class report; averages use released scores only. */
export function useGradebook(classId: string | undefined) {
  return useLive<{ columns: GradebookColumn[]; rows: LiveGradebookRow[] }>(
    classId ? `lecturer:gradebook:${classId}` : null,
    async () => {
      const [report, roster] = await Promise.all([
        loadReport(classId!),
        api.get<ApiEnrollment[]>(`/classes/${classId}/enrollments?take=100`).then(rowsOf),
      ]);
      const codes = new Map(roster.map((e) => [e.studentId, e.student.studentCode ?? '—']));
      const first = report.rows[0]?.grades ?? [];
      let essay = 0;
      let quiz = 0;
      const columns = first.map((g) => ({
        key: g.id,
        label: g.kind === 'quiz' ? `KT${++quiz}` : `BT${++essay}`,
        weight: g.title.length > 18 ? `${g.title.slice(0, 17)}…` : g.title,
      }));
      const rows = report.rows.map((r) => {
        const row: LiveGradebookRow = {
          id: r.student.id,
          studentName: r.student.fullName,
          studentCode: codes.get(r.student.id) ?? '—',
          average: r.average,
        };
        for (const g of r.grades) row[g.id] = g.score;
        return row;
      });
      return { columns, rows };
    },
    {
      columns: FIXTURE_COLUMNS,
      rows: INITIAL_GRADEBOOK_ROWS.map((r) => ({ ...r, average: null, late: r.bt2Late ? { bt2: true } : undefined })),
    },
    { columns: [], rows: [] }
  );
}

export interface NewAssignment {
  classId: string;
  title: string;
  instructions: string;
  kind: 'essay' | 'quiz';
  opensAt: string;
  dueAt: string;
  late: boolean;
  duration?: number;
  attemptsAllowed?: number;
  questions?: unknown[];
  targetIds?: string[];
}

/** Creates and publishes an assignment, then refreshes lists that show it. */
export async function createAssignmentRemote(input: NewAssignment) {
  await api.post(`/classes/${input.classId}/assignments`, {
    title: input.title.trim(),
    instructions: input.instructions.trim() || input.title.trim(),
    kind: input.kind,
    opensAt: input.opensAt,
    dueAt: input.dueAt,
    late: input.late,
    published: true,
    ...(input.kind === 'quiz'
      ? { questions: input.questions, duration: input.duration ?? 30, attemptsAllowed: input.attemptsAllowed ?? 1 }
      : {}),
    ...(input.targetIds?.length ? { targetIds: input.targetIds } : {}),
  });
  invalidateLive('lecturer:assignments');
}

export interface QuizResultRow {
  id: string;
  name: string;
  code: string;
  initials: string;
  correct: number;
  total: number;
  score: number;
  studentId?: string;
}
export interface QuizResults {
  rows: QuizResultRow[];
  released: boolean;
  classId: string;
  meta: string;
  pill: string;
  classSize: number;
  questionCount: number;
  analysis: { prompt: string; finished: number; correct: number; options?: string[]; key?: string[]; picks?: Record<string, number> }[];
}

/** Latest finished attempt per student plus per-question analysis (lecturer view). */
export function useQuizResults(assignmentId: string | undefined) {
  return useLive<QuizResults | null>(
    assignmentId ? `lecturer:quiz-results:${assignmentId}` : null,
    async () => {
      const a = await loadAssignment(assignmentId!);
      const cls = (await classesReady()).find((c) => c.id === a.classId);
      const latest = new Map<string, NonNullable<ApiAssignmentDetail['attempts']>[number]>();
      for (const t of a.attempts ?? []) {
        if (!t.finishedAt) continue;
        const prev = latest.get(t.student.id);
        if (!prev || t.number > prev.number) latest.set(t.student.id, t);
      }
      const roster = rowsOf(await api.get<ApiEnrollment[]>(`/classes/${a.classId}/enrollments?take=100`));
      const codes = new Map(roster.map((e) => [e.studentId, e.student.studentCode ?? '—']));
      const count = a.attempts?.[0]?.questions.length ?? a.analysis?.length ?? 0;
      const rows = [...latest.values()].map((t) => ({
        id: t.id,
        studentId: t.student.id,
        name: t.student.fullName,
        code: codes.get(t.student.id) ?? '—',
        initials: initialsOf(t.student.fullName),
        score: t.score ?? 0,
        total: count,
        correct: Math.round(((t.score ?? 0) / 10) * count),
      }));
      // Option pick counts per question, from the same latest attempts.
      const questions = a.attempts?.[0]?.questions ?? [];
      const analysis = (a.analysis ?? []).map((q, i) => {
        const picks: Record<string, number> = {};
        for (const t of latest.values()) for (const v of t.answers[i] ?? []) picks[v] = (picks[v] ?? 0) + 1;
        return { ...q, options: questions[i]?.options, key: questions[i]?.key, picks };
      });
      return {
        rows,
        released: a.released,
        classId: a.classId,
        meta: `${a.class.name} · Đóng ${ddmm(a.dueAt)}, ${hhmm(a.dueAt)}`,
        pill: `${cls?.code ?? ''} · ${cls?.studentCount ?? roster.length} sinh viên`,
        classSize: cls?.studentCount ?? roster.length,
        questionCount: count,
        analysis,
      };
    },
    null,
    null
  );
}

export async function releaseQuiz(assignmentId: string) {
  await api.post(`/assignments/${assignmentId}/release`, {});
  invalidateLive(`lecturer:quiz-results:${assignmentId}`);
  invalidateLive('lecturer:assignments');
}

/** Students needing attention, from the class report: missing work, absences, low average. */
export function useAtRiskStudents(classId: string | undefined) {
  return useLive<AtRiskStudentItem[]>(
    classId ? `lecturer:at-risk:${classId}` : null,
    async () => {
      const [report, roster] = await Promise.all([
        loadReport(classId!),
        api.get<ApiEnrollment[]>(`/classes/${classId}/enrollments?take=100`).then(rowsOf),
      ]);
      const cls = (await classesReady()).find((c) => c.id === classId);
      const codes = new Map(roster.map((e) => [e.studentId, e.student.studentCode ?? '—']));
      const label = cls ? `${cls.code} – ${cls.name}` : report.className;
      return report.rows.flatMap((r): AtRiskStudentItem[] => {
        const missing = r.grades.filter((g) => !g.submitted);
        const absences = r.counts.absent;
        const base = { id: r.student.id, studentName: r.student.fullName, studentCode: codes.get(r.student.id) ?? '—', initials: initialsOf(r.student.fullName), classLabel: label };
        if (r.average !== null && r.average < 5)
          return [{ ...base, category: 'score_drop', headline: `Điểm TB ${scoreVi(r.average)}`, detail: 'Dưới mức đạt 5,0', priority: 'Ưu tiên cao' }];
        if (absences >= 2)
          return [{ ...base, category: 'absence', headline: `Vắng ${absences} buổi`, detail: `${absences}/${absences + r.counts.present + r.counts.late + r.counts.excused} buổi`, priority: absences >= 3 ? 'Ưu tiên cao' : 'Cần theo dõi' }];
        if (missing.length >= 1 && (r.atRisk || missing.length >= 2))
          return [{ ...base, category: 'missing', headline: `Chưa nộp ${missing.length} bài tập`, detail: missing.map((g) => g.title).slice(0, 2).join(' & '), priority: 'Cần theo dõi' }];
        return [];
      });
    },
    INITIAL_AT_RISK_STUDENTS,
    []
  );
}

export interface OutlineChapter {
  id: string;
  title: string;
}
export interface OutlineLesson {
  id: string;
  chapterId: string;
  orderLabel: string;
  title: string;
  status: 'published' | 'scheduled' | 'draft';
  formatLabel: string;
  metaLine: string;
}
interface ApiOutline {
  chapters: { id: string; title: string; _count?: { lessons: number } }[];
  rows: { id: string; chapterId: string; order: number; title: string; kind: string; publishAt: string | null; _count?: { progress: number } }[];
}

const KIND_LABEL: Record<string, string> = { video: 'Video', reading: 'Bài đọc', pdf: 'PDF' };

/** Chapters and lessons of one class for the lecturer (GET /classes/:id/lessons?outline=true). */
export function useLessonOutline(classId: string | undefined, fixture: { chapters: OutlineChapter[]; lessons: OutlineLesson[] }) {
  return useLive<{ chapters: OutlineChapter[]; lessons: OutlineLesson[] }>(
    classId ? `lecturer:outline:${classId}` : null,
    async () => {
      const outline = await api.get<ApiOutline>(`/classes/${classId}/lessons?outline=true&take=100`);
      const students = (await classesReady()).find((c) => c.id === classId)?.studentCount ?? 0;
      const now = Date.now();
      return {
        chapters: outline.chapters.map((c, i) => ({ id: c.id, title: `Chương ${i + 1} · ${c.title}` })),
        lessons: outline.rows.map((l) => {
          const status = !l.publishAt ? 'draft' : new Date(l.publishAt).getTime() > now ? 'scheduled' : 'published';
          const n = String(l.order).padStart(2, '0');
          return {
            id: l.id,
            chapterId: l.chapterId,
            orderLabel: n,
            title: `${n}. ${l.title}`,
            status,
            formatLabel: KIND_LABEL[l.kind] ?? l.kind,
            metaLine:
              status === 'published'
                ? `Đã xem ${l._count?.progress ?? 0}/${students} sinh viên`
                : status === 'scheduled'
                  ? `${hhmm(l.publishAt!)} · ${ddmmyyyy(l.publishAt!)} · Chưa đăng`
                  : 'Chỉ giảng viên nhìn thấy · Chưa đăng',
          };
        }),
      };
    },
    fixture,
    { chapters: [], lessons: [] }
  );
}

export async function addChapter(classId: string, title: string) {
  await api.post(`/classes/${classId}/chapters`, { title: title.trim() });
  invalidateLive(`lecturer:outline:${classId}`);
}

/** Moves a lesson to the position of another lesson in the same chapter. */
export async function moveLesson(classId: string, source: string, target: string) {
  await api.patch(`/classes/${classId}/lesson-order`, { kind: 'lesson', source, target });
  invalidateLive(`lecturer:outline:${classId}`);
}

/** Ready lesson files across the lecturer's classes; folders are the class names. */
export function useLecturerLibrary() {
  return useLive<{ folders: LibraryFolderItem[]; documents: LibraryDocumentItem[] }>(
    'lecturer:library',
    async () => {
      const classes = (await classesReady()).filter((c) => c.status === 'active');
      const lists = await Promise.all(
        classes.map((c) =>
          api
            .get<{ id: string; mime: string; size: number | null; createdAt: string; lesson?: { title: string } }[]>(`/classes/${c.id}/materials`)
            .then(rowsOf)
            .catch(() => [])
        )
      );
      const documents = lists.flatMap((files, i) =>
        files.map((f) => {
          const mb = f.size ? f.size / 1048576 : 0;
          const pdf = f.mime === 'application/pdf';
          return {
            id: f.id,
            name: f.lesson?.title ?? 'Tài liệu',
            type: pdf ? ('pdf' as const) : ('doc' as const),
            sizeLabel: mb ? `${mb.toFixed(1)} MB` : '—',
            sizeMb: Math.round(mb * 10) / 10,
            updatedAt: ddmmyyyy(f.createdAt),
            subtitle: `${mb ? `${mb.toFixed(1)} MB · ` : ''}${classes[i].name}`,
            folder: classes[i].name,
            formatLabel: pdf ? 'PDF' : 'Ảnh',
            pagesOrDuration: '—',
            usedInClasses: [classes[i].name],
            description: f.lesson?.title ?? '',
          };
        })
      );
      return { folders: classes.map((c) => ({ id: c.id, name: c.name })), documents };
    },
    { folders: INITIAL_LIBRARY_FOLDERS, documents: INITIAL_LIBRARY_DOCUMENTS },
    { folders: [], documents: [] }
  );
}
