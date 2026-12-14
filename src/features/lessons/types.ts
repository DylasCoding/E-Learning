import type { ID } from '@/types';

export type LessonContentType = 'video' | 'article' | 'quiz';

export interface Lesson {
  id: ID;
  courseId: ID;
  sectionTitle?: string;
  title: string;
  order: number;
  type: LessonContentType;
  durationSeconds: number;
  videoUrl?: string;
  isPreview?: boolean;
  isCompleted?: boolean;
}

export interface LessonProgress {
  lessonId: ID;
  watchedSeconds: number;
  completed: boolean;
}
