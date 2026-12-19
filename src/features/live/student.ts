/** API-backed data for student screens that used static fixtures. */
import type { QuizQuestion } from '@/features/assignments/data/quizData';
import { MOCK_CLASS_MATERIALS, MOCK_CLASS_MEMBERS, type ClassMaterialItem, type ClassMemberItem } from '@/features/classes/data/classData';
import {
  MOCK_CLASS_GRADES,
  OCTOBER_2026_ATTENDANCE,
  STUDENT_BADGES,
  type AchievementBadge,
  type AttendanceDayStatus,
  type ClassGradeSummary,
} from '@/features/grades/data/gradesData';
import { api } from '@/services/api';

import { ddmmyyyy, rankOf, rowsOf, vnParts } from './format';
import { classesReady } from './lecturer';
import { invalidateLive, useLive } from './useLive';

interface ApiOverview {
  id: string;
  name: string;
  average: number | null;
  submitted: number;
  late: number;
  onTime: number;
  totalAssignments: number;
  lessonsWatched: number;
  lessonsTotal: number;
}
interface ApiReportGrade {
  id: string;
  title: string;
  kind: 'essay' | 'quiz';
  gradedAt: string | null;
  submitted: boolean;
  score: number | null;
}
interface ApiReport {
  rows: { student: { id: string }; grades: ApiReportGrade[] }[];
}

/** Per-class grade summaries (GET /grades/overview plus the student's own report row). */
export function useStudentGrades() {
  return useLive<ClassGradeSummary[]>(
    'student:grades',
    async () => {
      const overview = rowsOf(await api.get<ApiOverview[]>('/grades/overview'));
      const lecturers = new Map((await classesReady()).map((c) => [c.id, c.lecturerName]));
      const reports = await Promise.all(
        overview.map((c) => api.get<ApiReport>(`/classes/${c.id}/report?take=1`).catch(() => ({ rows: [] }) as ApiReport))
      );
      return overview.map((c, i) => {
        const grades = reports[i].rows[0]?.grades ?? [];
        const average = c.average ?? 0;
        return {
          id: c.id,
          className: c.name,
          lecturerName: lecturers.get(c.id) ?? '',
          average,
          rank: rankOf(average),
          lessonsWatched: c.lessonsWatched,
          lessonsTotal: Math.max(c.lessonsTotal, 1),
          submitted: c.submitted,
          totalAssignments: c.totalAssignments,
          onTime: c.onTime,
          late: c.late,
          components: grades.map((g) => ({
            id: g.id,
            title: g.title,
            weight: g.kind === 'quiz' ? 'Trắc nghiệm' : 'Tự luận',
            score: g.score ?? 0,
            maxScore: 10,
            date: g.gradedAt ? ddmmyyyy(g.gradedAt) : '—',
            note: g.score === null ? (g.submitted ? 'Chờ công bố điểm' : 'Chưa nộp') : undefined,
          })),
        };
      });
    },
    MOCK_CLASS_GRADES,
    []
  );
}

interface ApiOwnSession {
  startsAt: string;
  attendance?: { studentId: string; status: string }[];
}

/** Attendance marks for one class and Vietnam calendar month ("YYYY-MM"), keyed by day of month. */
export function useStudentAttendance(classId: string | undefined, month: string) {
  return useLive<Record<number, AttendanceDayStatus>>(
    classId ? `student:attendance:${classId}:${month}` : null,
    async () => {
      const sessions = rowsOf(await api.get<ApiOwnSession[]>(`/classes/${classId}/sessions?month=${month}`));
      const days: Record<number, AttendanceDayStatus> = {};
      for (const s of sessions) {
        const mark = s.attendance?.[0]?.status as AttendanceDayStatus | undefined;
        const { day } = vnParts(s.startsAt);
        days[day] = mark ?? 'none';
      }
      return days;
    },
    OCTOBER_2026_ATTENDANCE,
    {}
  );
}

interface ApiAchievements {
  badges: { id: string; earned: boolean; date: string | null }[];
}

/** Badge titles stay in the app; earned flags come from GET /grades/achievements. */
export function useStudentBadges() {
  return useLive<AchievementBadge[]>(
    'student:badges',
    async () => {
      const result = await api.get<ApiAchievements>('/grades/achievements');
      const earned = new Map(result.badges.map((b) => [b.id, b]));
      return STUDENT_BADGES.map((b) => {
        const e = earned.get(b.id);
        return e ? { ...b, earned: e.earned, subtitle: e.date ? `${b.subtitle} · ${ddmmyyyy(e.date)}` : b.subtitle } : { ...b, earned: false };
      });
    },
    STUDENT_BADGES,
    []
  );
}

interface ApiEnrollment {
  studentId: string;
  status: string;
  student: { id: string; fullName: string; studentCode?: string | null };
}

/** Lecturer plus active classmates (GET /classes/:id/enrollments). Contact details are private. */
export function useClassMembers(classId: string | undefined) {
  return useLive<ClassMemberItem[]>(
    classId ? `class:members:${classId}` : null,
    async () => {
      const rows = rowsOf(await api.get<ApiEnrollment[]>(`/classes/${classId}/enrollments?take=100`));
      const cls = (await classesReady()).find((c) => c.id === classId);
      return [
        ...(cls ? [{ id: cls.lecturerId, name: cls.lecturerName, role: 'lecturer' as const, email: '' }] : []),
        ...rows.map((r) => ({
          id: r.student.id,
          name: r.student.fullName,
          role: 'student' as const,
          code: r.student.studentCode ?? undefined,
          email: '',
        })),
      ];
    },
    MOCK_CLASS_MEMBERS,
    []
  );
}

interface ApiMaterial {
  id: string;
  mime: string;
  size: number | null;
  createdAt: string;
  lesson?: { id: string; title: string; chapter?: { title: string } };
}

/** Ready PDF and image files attached to the class's published lessons. */
export function useClassMaterials(classId: string | undefined) {
  return useLive<ClassMaterialItem[]>(
    classId ? `class:materials:${classId}` : null,
    async () => {
      const rows = rowsOf(await api.get<ApiMaterial[]>(`/classes/${classId}/materials`));
      return rows.map((m) => ({
        id: m.id,
        classId: classId!,
        folder: m.lesson?.chapter?.title ?? 'Tài liệu',
        name: m.lesson?.title ?? 'Tài liệu bài học',
        type: m.mime === 'application/pdf' ? ('pdf' as const) : ('doc' as const),
        sizeLabel: m.size ? `${(m.size / 1048576).toFixed(1)} MB` : '—',
        updatedAt: ddmmyyyy(m.createdAt),
        mime: m.mime,
      }));
    },
    MOCK_CLASS_MATERIALS,
    []
  );
}

// ---------------------------------------------------------------------------
// Quizzes

interface ApiAttemptQuestion {
  prompt: string;
  type: 'single' | 'multiple' | 'short';
  options: string[];
  hint?: string;
  key?: string[];
  explanation?: string;
}
export interface ApiAttempt {
  id: string;
  title: string;
  number: number;
  attemptsAllowed: number;
  duration: number;
  serverTime: string;
  startedAt: string;
  expiresAt: string;
  finishedAt: string | null;
  answers: string[][];
  score: number | null;
  questions: ApiAttemptQuestion[];
}
interface ApiQuizDetail {
  title: string;
  instructions: string;
  opensAt: string;
  dueAt: string;
  duration: number;
  attemptsAllowed: number;
  count: number;
  released: boolean;
  class?: { name: string };
  attempts?: { id: string; number: number; finishedAt: string | null; score: number | null }[];
}

const LETTERS = 'ABCDEFGHIJ';

/** API attempt questions → the quiz screens' question shape. Keys appear only once released. */
export function toQuizQuestions(questions: ApiAttemptQuestion[]): QuizQuestion[] {
  return questions.map((q, i) => ({
    id: `q${i + 1}`,
    order: i + 1,
    type: q.type === 'short' ? 'short_text' : q.type,
    points: Math.round((10 / Math.max(questions.length, 1)) * 100) / 100,
    topic: '',
    prompt: q.prompt,
    hintFlow: q.hint ? [q.hint] : undefined,
    options: q.type === 'short' ? undefined : q.options.map((o, j) => ({ id: LETTERS[j], label: `${LETTERS[j]}. ${o}` })),
    correctOptionIds: q.key && q.type !== 'short' ? q.key.map((k) => LETTERS[q.options.indexOf(k)]).filter(Boolean) : undefined,
    correctTextKeywords: q.key && q.type === 'short' ? q.key.map((k) => k.toLowerCase()) : undefined,
    sampleAnswer: q.type === 'short' ? q.key?.[0] : undefined,
    explanation: q.explanation ?? '',
  }));
}

/** Screen answers (option letters or text) → API answers (option texts). */
export function toApiAnswers(questions: ApiAttemptQuestion[], answers: Record<string, string[] | string>) {
  return questions.map((q, i) => {
    const a = answers[`q${i + 1}`];
    if (q.type === 'short') return typeof a === 'string' && a.trim() ? [a.trim().slice(0, 200)] : [];
    return (Array.isArray(a) ? a : []).map((letter) => q.options[LETTERS.indexOf(letter)]).filter(Boolean);
  });
}

/** API answers → screen answers, to resume an attempt. */
export function fromApiAnswers(questions: ApiAttemptQuestion[], answers: string[][]) {
  const out: Record<string, string[] | string> = {};
  questions.forEach((q, i) => {
    const a = answers[i] ?? [];
    if (!a.length) return;
    out[`q${i + 1}`] = q.type === 'short' ? a[0] : a.map((v) => LETTERS[q.options.indexOf(v)]).filter(Boolean);
  });
  return out;
}

export interface QuizInfo {
  title: string;
  className: string;
  count: number;
  duration: number;
  attemptsAllowed: number;
  attemptsUsed: number;
  opensAt: string;
  dueAt: string;
  status: 'open' | 'upcoming' | 'closed';
  lastAttemptId?: string;
}

/** Quiz intro details for the signed-in student (GET /assignments/:id). */
export function useQuizInfo(assignmentId: string | undefined) {
  return useLive<QuizInfo | null>(
    assignmentId ? `quiz:info:${assignmentId}` : null,
    async () => {
      const a = await api.get<ApiQuizDetail>(`/assignments/${assignmentId}`);
      const now = Date.now();
      const finished = (a.attempts ?? []).filter((t) => t.finishedAt);
      return {
        title: a.title,
        className: a.class?.name ?? '',
        count: a.count,
        duration: a.duration,
        attemptsAllowed: a.attemptsAllowed,
        attemptsUsed: finished.length,
        opensAt: a.opensAt,
        dueAt: a.dueAt,
        status: new Date(a.opensAt).getTime() > now ? 'upcoming' : new Date(a.dueAt).getTime() <= now ? 'closed' : 'open',
        lastAttemptId: (a.attempts ?? [])[0]?.id,
      };
    },
    null,
    null
  );
}

/** Starts a new attempt or resumes the unfinished one (POST /assignments/:id/attempts). */
export function useQuizAttempt(assignmentId: string | undefined) {
  return useLive<ApiAttempt | null>(
    assignmentId ? `quiz:attempt:${assignmentId}` : null,
    () => api.post<ApiAttempt>(`/assignments/${assignmentId}/attempts`, {}),
    null,
    null
  );
}

export async function saveQuizAnswers(attemptId: string, answers: string[][]) {
  await api.patch(`/attempts/${attemptId}`, { answers });
}

/** Finalises the attempt. The score stays hidden until the lecturer releases results. */
export async function submitQuizAttempt(assignmentId: string, attemptId: string, answers: string[][]) {
  const result = await api.post<ApiAttempt>(`/attempts/${attemptId}/submit`, { answers });
  invalidateLive(`quiz:attempt:${assignmentId}`);
  invalidateLive(`quiz:info:${assignmentId}`);
  invalidateLive('student:grades');
  return result;
}
