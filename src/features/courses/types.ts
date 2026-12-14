import type { ID, ISODateString } from '@/types';

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Course {
  id: ID;
  title: string;
  slug: string;
  summary: string;
  thumbnailUrl?: string;
  category: string;
  level: CourseLevel;
  instructorName: string;
  durationSeconds: number;
  lessonCount: number;
  rating: number;
  enrolledCount: number;
  price: number;
  updatedAt: ISODateString;
}

export interface CourseFilterParams {
  query?: string;
  category?: string;
  level?: CourseLevel;
  page?: number;
  limit?: number;
}
