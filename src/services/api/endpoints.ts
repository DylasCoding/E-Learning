export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
  },
  COURSES: {
    LIST: '/courses',
    DETAIL: (courseId: string) => `/courses/${courseId}`,
    ENROLL: (courseId: string) => `/courses/${courseId}/enroll`,
  },
  LESSONS: {
    BY_COURSE: (courseId: string) => `/courses/${courseId}/lessons`,
    DETAIL: (lessonId: string) => `/lessons/${lessonId}`,
    COMPLETE: (lessonId: string) => `/lessons/${lessonId}/complete`,
  },
  PROFILE: {
    ME: '/profile',
    PROGRESS: '/profile/progress',
  },
} as const;
