import { useResource } from '@/services/api/resources';

export type StudentClassSummary = {
  id: string;
  className: string;
  semester: string;
  average: number | null;
  scored: number;
  submitted: number;
  late: number;
  onTime: number;
  totalAssignments: number;
  lessonsWatched: number;
  lessonsTotal: number;
};

export function useGradeOverview(enabled = true) {
  return useResource<StudentClassSummary[]>('/grades/overview', enabled, 20000);
}
