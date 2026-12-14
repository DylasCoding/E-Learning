import type { ID } from '@/types';

export interface LearningStats {
  enrolledCourses: number;
  completedCourses: number;
  completedLessons: number;
  totalStudySeconds: number;
  streakDays: number;
}

export interface UserProfile {
  id: ID;
  fullName: string;
  email: string;
  bio?: string;
  avatarUrl?: string;
  stats: LearningStats;
}
