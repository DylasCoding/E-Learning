/**
 * Central static routes map matching the 11-module Figma prototype architecture.
 */
export const ROUTES = {
  ROOT: '/',
  // Module 1: Onboarding & Auth
  AUTH: {
    SPLASH: '/(auth)/splash',
    INTRO: '/(auth)/intro',
    LOGIN: '/(auth)/login',
    REGISTER: '/(auth)/register',
    VERIFY_EMAIL: '/(auth)/verify-email',
    FORGOT_PASSWORD: '/(auth)/forgot-password',
    ROLE: '/(auth)/role',
    SCHOOL: '/(auth)/school',
    PERMISSIONS: '/(auth)/permissions',
    GUIDE: '/(auth)/guide',
    PROFILE_SETUP: '/(auth)/profile-setup',
  },
  // Student 5 Bottom Tabs
  STUDENT_TABS: {
    HOME: '/(student)/(tabs)',
    CLASSES: '/(student)/(tabs)/classes',
    ASSIGNMENTS: '/(student)/(tabs)/assignments',
    MESSAGES: '/(student)/(tabs)/messages',
    PROFILE: '/(student)/(tabs)/profile',
  },
  // Module 2: Student Class routes
  STUDENT_CLASS: {
    JOIN: '/(student)/class/join',
    JOIN_QR: '/(student)/class/join-qr',
    DETAIL: '/(student)/class/[id]',
    ANNOUNCEMENT: '/(student)/class/announcement/[id]',
    SESSION: '/(student)/class/session/[id]',
    MATERIALS: '/(student)/class/materials/[id]',
  },
  // Module 3: Student Lessons routes
  STUDENT_LESSONS: {
    LIST: '/(student)/lessons',
    VIDEO: '/(student)/lessons/video/[id]',
    VIDEO_LANDSCAPE: '/(student)/lessons/video-landscape/[id]',
    READING: '/(student)/lessons/reading/[id]',
    PDF: '/(student)/lessons/pdf/[id]',
    NOTES: '/(student)/lessons/notes/[id]',
    OFFLINE: '/(student)/lessons/offline',
  },
  // Lecturer 5 Bottom Tabs
  LECTURER_TABS: {
    HOME: '/(lecturer)/(tabs)',
    CLASSES: '/(lecturer)/(tabs)/classes',
    GRADING: '/(lecturer)/(tabs)/grading',
    MESSAGES: '/(lecturer)/(tabs)/messages',
    PROFILE: '/(lecturer)/(tabs)/profile',
  },
  // Module 11: Shared Profile & Settings routes
  SHARED: {
    NOTIFICATIONS: '/(shared)/notifications',
    EDIT_PROFILE: '/(shared)/edit-profile',
    SETTINGS: '/(shared)/settings',
    NOTIFICATION_SETTINGS: '/(shared)/notification-settings',
    SECURITY: '/(shared)/security',
    CHANGE_PASSWORD: '/(shared)/change-password',
    HELP: '/(shared)/help',
    SUPPORT_FORM: '/(shared)/support-form',
  },
} as const;
