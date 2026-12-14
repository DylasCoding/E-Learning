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
  // Lecturer 5 Bottom Tabs
  LECTURER_TABS: {
    HOME: '/(lecturer)/(tabs)',
    CLASSES: '/(lecturer)/(tabs)/classes',
    GRADING: '/(lecturer)/(tabs)/grading',
    MESSAGES: '/(lecturer)/(tabs)/messages',
    PROFILE: '/(lecturer)/(tabs)/profile',
  },
} as const;
