import { useResource } from '@/services/api/resources';
export type Course = {
  id: string;
  name: string;
  coverId?: string | null;
  courseCode: string;
  pendingCount?: number;
  description: string;
  subject: string;
  semester: string;
  lecturer: { id: string; fullName: string };
  room: string;
  scheduleText: string;
  code: string;
  archived: boolean;
  autoJoin: boolean;
  chatDisabled: boolean;
  _count: { enrollments: number; assignments?: number };
};
export function courseTitle(course: { name: string; courseCode?: string }) {
  const { name, courseCode } = course;
  return courseCode && !name.startsWith(courseCode) ? courseCode + ' – ' + name : name;
}

export type Member = {
  updatedAt: string;
  studentId: string;
  student: { id: string; fullName: string; studentCode?: string };
  status: string;
};
export const useClasses = (search = '', skip = 0, archived?: boolean, enabled = true) =>
  useResource<Course[]>(
    '/classes?skip=' +
      skip +
      (archived === undefined ? '' : '&archived=' + archived) +
      (search.trim() ? '&search=' + encodeURIComponent(search.trim()) : ''),
    enabled,
  );
export const useClass = (id: string, refreshOnMount = false) =>
  useResource<Course>('/classes/' + id, !!id, undefined, refreshOnMount);
export const useRoster = (id: string, status = 'active', enabled = true, skip = 0) =>
  useResource<Member[]>('/classes/' + id + '/enrollments?status=' + status + '&skip=' + skip, enabled);

export type MeetingSummary = {
  id: string;
  classId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  meetingUrl?: string | null;
  agenda?: string | null;
  class: { name: string; room: string; lecturer: { fullName: string; department?: string | null } };
};
type Home = {
  classCount: number;
  meetings: MeetingSummary[];
  pendingLeaves?: number;
  assignment?: { id: string; title: string; kind: string; dueAt: string; class: { name: string } };
  announcement?: { id: string; title: string; publishAt: string; class: { name: string; lecturer: { fullName: string } }; _count: { comments: number } };
  progress?: { seconds: number; lesson: { id: string; title: string; kind: string } };
};
export function useHome(enabled = true) {
  return useResource<Home>('/home', enabled, 30000);
}
