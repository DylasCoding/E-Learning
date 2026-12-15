import { useResource } from '@/services/api/resources';
export type Course = {
  id: string;
  name: string;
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
export type Member = {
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
export const useClass = (id: string) => useResource<Course>('/classes/' + id, !!id);
export const useRoster = (id: string, status = 'active', enabled = true, skip = 0) =>
  useResource<Member[]>('/classes/' + id + '/enrollments?status=' + status + '&skip=' + skip, enabled);
