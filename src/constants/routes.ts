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
    MEMBERS: '/(student)/class/members/[id]',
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
  // Module 4: Student Exercises & Test routes
  STUDENT_ASSIGNMENTS: {
    ESSAY_DETAIL: '/(student)/assignments/essay/[id]',
    ESSAY_COMPOSE: '/(student)/assignments/compose/[id]',
    ESSAY_CAMERA: '/(student)/assignments/camera',
    ESSAY_SUCCESS: '/(student)/assignments/success',
    QUIZ_INTRO: '/(student)/assignments/quiz/[id]',
    QUIZ_TAKE: '/(student)/assignments/quiz/take/[id]',
    QUIZ_RESULT: '/(student)/assignments/quiz/result/[id]',
    QUIZ_REVIEW: '/(student)/assignments/quiz/review/[id]',
  },
  // Module 5: Student Mark & Progress routes
  STUDENT_GRADES: {
    OVERVIEW: '/(student)/grades',
    CLASS_DETAIL: '/(student)/grades/[id]',
    PROGRESS: '/(student)/grades/progress',
    ATTENDANCE: '/(student)/grades/attendance',
    LEAVE_REQUEST: '/(student)/grades/leave-request',
    BADGES: '/(student)/grades/badges',
  },
  // Lecturer 5 Bottom Tabs
  LECTURER_TABS: {
    HOME: '/(lecturer)/(tabs)',
    CLASSES: '/(lecturer)/(tabs)/classes',
    GRADING: '/(lecturer)/(tabs)/grading',
    MESSAGES: '/(lecturer)/(tabs)/messages',
    PROFILE: '/(lecturer)/(tabs)/profile',
  },
  // Module 6: Lecturer Class Management routes
  LECTURER_CLASS: {
    CREATE: '/(lecturer)/class/create',
    CREATE_SUCCESS: '/(lecturer)/class/create-success',
    DETAIL: '/(lecturer)/class/[id]',
    SETTINGS: '/(lecturer)/class/settings/[id]',
    STUDENTS: '/(lecturer)/class/students/[id]',
    ADD_STUDENTS: '/(lecturer)/class/add-students/[id]',
    STUDENT_PROFILE: '/(lecturer)/class/student-profile/[id]',
    ATTENDANCE: '/(lecturer)/class/attendance/[id]',
    ATTENDANCE_HISTORY: '/(lecturer)/class/attendance-history/[id]',
    LEAVE_APPROVALS: '/(lecturer)/class/leave-approvals',
    POST_ANNOUNCEMENT: '/(lecturer)/class/post-announcement/[id]',
  },
  // Module 7: Lecturer Lessons & Document routes
  LECTURER_LESSONS: {
    MANAGE: '/(lecturer)/lessons/manage',
    CREATE: '/(lecturer)/lessons/create',
    UPLOAD: '/(lecturer)/lessons/upload',
    PUBLISH: '/(lecturer)/lessons/publish',
    PREVIEW: '/(lecturer)/lessons/preview',
    LIBRARY: '/(lecturer)/lessons/library',
  },
  // Module 8: Lecturer Assign & Grade routes
  LECTURER_ASSIGNMENTS: {
    LIST: '/(lecturer)/assignments/list',
    CREATE_ESSAY: '/(lecturer)/assignments/create-essay',
    QUIZ_SETUP: '/(lecturer)/assignments/quiz-setup',
    QUIZ_QUESTIONS: '/(lecturer)/assignments/quiz-questions',
    QUESTION_BANK: '/(lecturer)/assignments/question-bank',
    ASSIGN: '/(lecturer)/assignments/assign',
    TRACKING: '/(lecturer)/assignments/tracking/[id]',
    GRADE_ESSAY: '/(lecturer)/assignments/grade/[id]',
    RETURN_SUBMISSIONS: '/(lecturer)/assignments/return',
    QUIZ_RESULT: '/(lecturer)/assignments/quiz-result/[id]',
    QUESTION_ANALYSIS: '/(lecturer)/assignments/question-analysis/[id]',
    GRADEBOOK: '/(lecturer)/assignments/gradebook/[id]',
  },
  // Module 9: Lecturer Report routes
  LECTURER_REPORTS: {
    OVERVIEW: '/(lecturer)/reports/[id]',
    STUDENT: '/(lecturer)/reports/student/[id]',
    AT_RISK: '/(lecturer)/reports/at-risk/[id]',
    EXPORT: '/(lecturer)/reports/export/[id]',
  },
  // Module 10 & 11: Shared Conversation, Calendar, Profile & Settings routes
  SHARED: {
    CHAT_DIRECT: '/(shared)/chat/[id]',
    CHAT_GROUP: '/(shared)/chat/group/[id]',
    QA_LIST: '/(shared)/qa/list',
    QA_NEW: '/(shared)/qa/new',
    QA_DETAIL: '/(shared)/qa/[id]',
    CALENDAR: '/(shared)/calendar/month',
    CALENDAR_WEEK: '/(shared)/calendar/week',
    CALENDAR_CREATE: '/(shared)/calendar/create',
    CALENDAR_EVENT: '/(shared)/calendar/[id]',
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
