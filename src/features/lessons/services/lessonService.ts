import { apiClient, API_ENDPOINTS } from '@/services/api';
import type { ApiResponse } from '@/types';

import type { Lesson, LessonProgress } from '../types';

export const lessonService = {
  getLessonsByCourse: (courseId: string, token?: string | null) =>
    apiClient.get<ApiResponse<Lesson[]>>(API_ENDPOINTS.LESSONS.BY_COURSE(courseId), { token }),

  getLessonById: (lessonId: string, token?: string | null) =>
    apiClient.get<ApiResponse<Lesson>>(API_ENDPOINTS.LESSONS.DETAIL(lessonId), { token }),

  markLessonComplete: (lessonId: string, token: string) =>
    apiClient.post<ApiResponse<LessonProgress>>(
      API_ENDPOINTS.LESSONS.COMPLETE(lessonId),
      undefined,
      { token }
    ),
};
