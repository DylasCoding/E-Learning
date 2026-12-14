import { apiClient, API_ENDPOINTS } from '@/services/api';
import type { ApiResponse, PaginatedResponse } from '@/types';

import type { Course, CourseFilterParams } from '../types';

export const courseService = {
  getCourses: (params?: CourseFilterParams) => {
    const search = new URLSearchParams();
    if (params?.query) search.set('q', params.query);
    if (params?.category) search.set('category', params.category);
    if (params?.level) search.set('level', params.level);
    if (params?.page) search.set('page', String(params.page));
    if (params?.limit) search.set('limit', String(params.limit));

    const suffix = search.toString() ? `?${search.toString()}` : '';
    return apiClient.get<ApiResponse<PaginatedResponse<Course>>>(
      `${API_ENDPOINTS.COURSES.LIST}${suffix}`
    );
  },

  getCourseById: (courseId: string) =>
    apiClient.get<ApiResponse<Course>>(API_ENDPOINTS.COURSES.DETAIL(courseId)),

  enrollCourse: (courseId: string, token: string) =>
    apiClient.post<ApiResponse<{ enrolled: boolean }>>(
      API_ENDPOINTS.COURSES.ENROLL(courseId),
      undefined,
      { token }
    ),
};
