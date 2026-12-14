import { create } from 'zustand';

export type UserRole = 'student' | 'lecturer';

export interface MockUser {
  id: string;
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  school: string;
  studentCode?: string;
  department?: string;
  phone?: string;
  bio?: string;
  avatarUrl?: string;
  dailyGoalMinutes: number;
  learnedTodayMinutes: number;
}

export interface MockSchool {
  id: string;
  name: string;
  shortName: string;
  city: string;
}

export interface MockClass {
  id: string;
  code: string;
  name: string;
  subject: string;
  semester: string;
  lecturerId: string;
  lecturerName: string;
  studentCount: number;
  lessonCount: number;
  completedLessons: number;
  scheduleText: string;
  room: string;
  status: 'active' | 'archived';
  enrollmentStatus: 'joined' | 'pending' | 'rejected' | 'not_joined';
  coverColor: string;
}

export interface MockAnnouncement {
  id: string;
  classId: string;
  authorName: string;
  authorRole: UserRole;
  title: string;
  content: string;
  createdAt: string;
  pinned?: boolean;
  comments: {
    id: string;
    authorName: string;
    content: string;
    createdAt: string;
  }[];
}

export interface MockLesson {
  id: string;
  classId: string;
  chapterTitle: string;
  order: number;
  title: string;
  type: 'video' | 'reading' | 'pdf';
  durationSeconds: number;
  status: 'completed' | 'in_progress' | 'unlocked' | 'locked';
  unlockAtLabel?: string;
  downloaded?: boolean;
  sizeMb?: number;
}

export interface MockLessonNote {
  id: string;
  lessonId: string;
  timestampLabel: string;
  content: string;
  updatedAt: string;
}

export interface MockAssignment {
  id: string;
  classId: string;
  className: string;
  title: string;
  type: 'essay' | 'quiz';
  dueDateLabel: string;
  status: 'todo' | 'submitted' | 'returned' | 'graded' | 'overdue';
  score?: number;
  maxScore: number;
  feedback?: string;
  submittedCount: number;
  totalStudents: number;
}

export interface MockLeaveRequest {
  id: string;
  classId: string;
  className: string;
  studentId: string;
  studentName: string;
  sessionDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  createdAt: string;
}

export interface MockConversation {
  id: string;
  type: 'direct' | 'group';
  title: string;
  subtitle: string;
  unreadCount: number;
  chatDisabled?: boolean;
  messages: {
    id: string;
    senderId: string;
    senderName: string;
    content: string;
    time: string;
  }[];
}

export interface MockNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  category: 'class' | 'assignment' | 'grade' | 'system';
}

export interface MockDbSnapshot {
  users: MockUser[];
  schools: MockSchool[];
  classes: MockClass[];
  announcements: MockAnnouncement[];
  lessons: MockLesson[];
  notes: MockLessonNote[];
  assignments: MockAssignment[];
  leaveRequests: MockLeaveRequest[];
  conversations: MockConversation[];
  notifications: MockNotification[];
}

export function createInitialMockDb(): MockDbSnapshot {
  return {
    users: [
      {
        id: 'stu-1',
        email: 'anhnm.23itb@vku.udn.vn',
        password: 'password123',
        fullName: 'Nguyễn Minh Anh',
        role: 'student',
        school: 'Trường ĐH CNTT & TT Việt - Hàn (VKU)',
        studentCode: '23ITB042',
        phone: '0905 123 456',
        bio: 'Sinh viên năm 4 chuyên ngành Thiết kế UX/UI & Mobile.',
        dailyGoalMinutes: 60,
        learnedTodayMinutes: 38,
      },
      {
        id: 'lec-1',
        email: 'baotq@vku.udn.vn',
        password: 'password123',
        fullName: 'ThS. Trần Quốc Bảo',
        role: 'lecturer',
        school: 'Trường ĐH CNTT & TT Việt - Hàn (VKU)',
        department: 'Khoa Khoa học Máy tính',
        phone: '0914 888 222',
        bio: 'Giảng viên Thiết kế giao diện & Phát triển ứng dụng di động.',
        dailyGoalMinutes: 60,
        learnedTodayMinutes: 60,
      },
    ],
    schools: [
      {
        id: 'sch-vku',
        name: 'Trường ĐH CNTT & TT Việt - Hàn (VKU)',
        shortName: 'VKU',
        city: 'Đà Nẵng',
      },
      {
        id: 'sch-dut',
        name: 'Trường ĐH Bách khoa – ĐH Đà Nẵng',
        shortName: 'DUT',
        city: 'Đà Nẵng',
      },
      {
        id: 'sch-due',
        name: 'Trường ĐH Kinh tế – ĐH Đà Nẵng',
        shortName: 'DUE',
        city: 'Đà Nẵng',
      },
      {
        id: 'sch-fpt',
        name: 'Trường ĐH FPT Đà Nẵng',
        shortName: 'FPTU',
        city: 'Đà Nẵng',
      },
      {
        id: 'sch-uit',
        name: 'Trường ĐH Công nghệ Thông tin – ĐHQG TP.HCM',
        shortName: 'UIT',
        city: 'TP. Hồ Chí Minh',
      },
    ],
    classes: [
      {
        id: 'cls-ux01',
        code: 'K7M2QX',
        name: 'Thiết kế giao diện UX01',
        subject: 'UX/UI Design',
        semester: 'HK1 · 2026–2027',
        lecturerId: 'lec-1',
        lecturerName: 'ThS. Trần Quốc Bảo',
        studentCount: 42,
        lessonCount: 12,
        completedLessons: 7,
        scheduleText: 'Thứ Tư · 18:00 – 19:30',
        room: 'Phòng B204',
        status: 'active',
        enrollmentStatus: 'joined',
        coverColor: '#2563eb',
      },
      {
        id: 'cls-rn02',
        code: 'RN2026',
        name: 'Lập trình Di động React Native',
        subject: 'Mobile Development',
        semester: 'HK1 · 2026–2027',
        lecturerId: 'lec-1',
        lecturerName: 'ThS. Trần Quốc Bảo',
        studentCount: 38,
        lessonCount: 10,
        completedLessons: 4,
        scheduleText: 'Thứ Sáu · 08:00 – 09:45',
        room: 'Phòng Lab A305',
        status: 'active',
        enrollmentStatus: 'joined',
        coverColor: '#0f766e',
      },
      {
        id: 'cls-db03',
        code: 'DB8812',
        name: 'Hệ quản trị Cơ sở dữ liệu',
        subject: 'Database Systems',
        semester: 'HK2 · 2025–2026',
        lecturerId: 'lec-1',
        lecturerName: 'ThS. Trần Quốc Bảo',
        studentCount: 45,
        lessonCount: 14,
        completedLessons: 14,
        scheduleText: 'Đã hoàn thành',
        room: 'Phòng C102',
        status: 'archived',
        enrollmentStatus: 'joined',
        coverColor: '#475569',
      },
      {
        id: 'cls-ai04',
        code: 'AI2026',
        name: 'Nhập môn Trí tuệ Nhân tạo',
        subject: 'Artificial Intelligence',
        semester: 'HK1 · 2026–2027',
        lecturerId: 'lec-1',
        lecturerName: 'ThS. Trần Quốc Bảo',
        studentCount: 35,
        lessonCount: 12,
        completedLessons: 0,
        scheduleText: 'Thứ Hai · 13:30 – 15:15',
        room: 'Phòng B108',
        status: 'active',
        enrollmentStatus: 'not_joined',
        coverColor: '#7c3aed',
      },
    ],
    announcements: [
      {
        id: 'ann-1',
        classId: 'cls-ux01',
        authorName: 'ThS. Trần Quốc Bảo',
        authorRole: 'lecturer',
        title: 'Lịch nộp bài thực hành Wireframe & Prototype tuần 6',
        content:
          'Các bạn hoàn thiện luồng chính trên Figma và nộp đường dẫn kèm file PDF tổng hợp trước 23:59 ngày 14/10.',
        createdAt: 'Hôm nay · 08:30',
        pinned: true,
        comments: [
          {
            id: 'cmt-1',
            authorName: 'Nguyễn Minh Anh',
            content: 'Thầy ơi có cần xuất kèm bản dark mode không ạ?',
            createdAt: '08:45',
          },
          {
            id: 'cmt-2',
            authorName: 'ThS. Trần Quốc Bảo',
            content: 'Chỉ cần hoàn thiện bản Light mode chuẩn là đạt yêu cầu em nhé.',
            createdAt: '08:52',
          },
        ],
      },
    ],
    lessons: [
      {
        id: 'les-1',
        classId: 'cls-ux01',
        chapterTitle: 'Chương 1 · Nền tảng Design System',
        order: 1,
        title: 'Bài 01: Hệ thống lưới & khoảng cách 8pt',
        type: 'video',
        durationSeconds: 306,
        status: 'completed',
        downloaded: true,
        sizeMb: 42,
      },
      {
        id: 'les-2',
        classId: 'cls-ux01',
        chapterTitle: 'Chương 1 · Nền tảng Design System',
        order: 2,
        title: 'Bài 02: Thiết kế Component & Variants',
        type: 'video',
        durationSeconds: 540,
        status: 'in_progress',
        downloaded: true,
        sizeMb: 68,
      },
      {
        id: 'les-3',
        classId: 'cls-ux01',
        chapterTitle: 'Chương 2 · Quy trình UX Research',
        order: 3,
        title: 'Bài 03: Tài liệu hướng dẫn Usability Testing',
        type: 'reading',
        durationSeconds: 420,
        status: 'unlocked',
      },
      {
        id: 'les-4',
        classId: 'cls-ux01',
        chapterTitle: 'Chương 2 · Quy trình UX Research',
        order: 4,
        title: 'Bài 04: Slide phân tích User Journey (12 trang)',
        type: 'pdf',
        durationSeconds: 300,
        status: 'unlocked',
      },
      {
        id: 'les-8',
        classId: 'cls-ux01',
        chapterTitle: 'Chương 3 · Kiểm thử & Bàn giao',
        order: 8,
        title: 'Bài 08: Handoff & Kiểm thử thực tế',
        type: 'video',
        durationSeconds: 720,
        status: 'locked',
        unlockAtLabel: '08:00 ngày 16/10',
      },
    ],
    notes: [
      {
        id: 'note-1',
        lessonId: 'les-2',
        timestampLabel: '01:40',
        content: 'Luôn dùng biến màu semantic thay vì mã hex cứng để dễ bảo trì theme.',
        updatedAt: '14/10/2026',
      },
    ],
    assignments: [
      {
        id: 'asg-1',
        classId: 'cls-ux01',
        className: 'Thiết kế giao diện UX01',
        title: 'Bài tập 03: Thiết kế luồng Onboarding & Đăng nhập',
        type: 'essay',
        dueDateLabel: '23:59 · 14/10/2026',
        status: 'todo',
        maxScore: 10,
        submittedCount: 34,
        totalStudents: 42,
      },
      {
        id: 'asg-2',
        classId: 'cls-ux01',
        className: 'Thiết kế giao diện UX01',
        title: 'Kiểm tra giữa kỳ: Nguyên lý UX & Design System',
        type: 'quiz',
        dueDateLabel: '20:00 · 15/10/2026',
        status: 'todo',
        maxScore: 10,
        submittedCount: 22,
        totalStudents: 42,
      },
      {
        id: 'asg-3',
        classId: 'cls-rn02',
        className: 'Lập trình Di động React Native',
        title: 'Bài tập 02: Xây dựng màn hình danh sách khóa học',
        type: 'essay',
        dueDateLabel: '10/10/2026',
        status: 'graded',
        score: 9.2,
        maxScore: 10,
        feedback: 'Bố cục rõ ràng, xử lý tốt trạng thái rỗng và lỗi mạng.',
        submittedCount: 38,
        totalStudents: 38,
      },
    ],
    leaveRequests: [
      {
        id: 'lv-1',
        classId: 'cls-ux01',
        className: 'Thiết kế giao diện UX01',
        studentId: 'stu-1',
        studentName: 'Nguyễn Minh Anh',
        sessionDate: '16/10/2026',
        reason: 'Tham dự hội thảo sinh viên nghiên cứu khoa học cấp trường.',
        status: 'pending',
        createdAt: '14/10/2026 · 08:15',
      },
    ],
    conversations: [
      {
        id: 'conv-1',
        type: 'direct',
        title: 'ThS. Trần Quốc Bảo',
        subtitle: 'Giảng viên · Thiết kế giao diện UX01',
        unreadCount: 1,
        messages: [
          {
            id: 'msg-1',
            senderId: 'lec-1',
            senderName: 'ThS. Trần Quốc Bảo',
            content: 'Em nhớ kiểm tra lại phần contrast của nút chính trước khi nộp nhé.',
            time: '09:20',
          },
        ],
      },
      {
        id: 'conv-2',
        type: 'group',
        title: 'Nhóm lớp UX01 · K7M2QX',
        subtitle: '42 thành viên',
        unreadCount: 3,
        chatDisabled: false,
        messages: [
          {
            id: 'msg-2',
            senderId: 'lec-1',
            senderName: 'ThS. Trần Quốc Bảo',
            content: 'Tối nay 18:00 lớp mình review prototype ở phòng B204 nhé cả lớp.',
            time: '08:05',
          },
        ],
      },
    ],
    notifications: [
      {
        id: 'noti-1',
        title: 'Bài tập sắp đến hạn',
        body: 'Bài tập 03: Thiết kế luồng Onboarding sẽ đóng lúc 23:59 hôm nay.',
        time: '15 phút trước',
        read: false,
        category: 'assignment',
      },
      {
        id: 'noti-2',
        title: 'Thông báo mới từ UX01',
        body: 'ThS. Trần Quốc Bảo vừa đăng lịch nộp bài tuần 6.',
        time: '1 giờ trước',
        read: false,
        category: 'class',
      },
      {
        id: 'noti-3',
        title: 'Đã có điểm bài tập',
        body: 'Bài tập 02 môn React Native đã được chấm: 9.2/10.',
        time: 'Hôm qua',
        read: true,
        category: 'grade',
      },
    ],
  };
}

interface MockDbStore extends MockDbSnapshot {
  resetDb: () => void;
  addUser: (user: MockUser) => void;
  updateUser: (userId: string, patch: Partial<MockUser>) => void;
  joinClassByCode: (code: string) => {
    status: 'joined' | 'pending' | 'already_joined' | 'not_found';
    cls?: MockClass;
  };
  leaveClass: (classId: string) => void;
  createClass: (input: { name: string; subject: string; semester: string; room: string; scheduleText?: string }) => MockClass;
  updateClass: (classId: string, patch: Partial<Pick<MockClass, 'name' | 'code' | 'subject' | 'room' | 'scheduleText'>>) => void;
  archiveClass: (classId: string) => void;
  createAnnouncement: (classId: string, authorName: string, title: string, content: string, scheduled?: string, pinned?: boolean) => void;
  createLesson: (input: { classId: string; chapterTitle: string; title: string; type: MockLesson['type']; scheduledLabel?: string }) => void;
  addComment: (announcementId: string, authorName: string, content: string) => void;
  completeLesson: (lessonId: string) => void;
  toggleLessonDownload: (lessonId: string) => void;
  submitAssignment: (assignmentId: string, submissionText?: string, score?: number) => void;
  createAssignment: (input: {
    classId: string;
    className: string;
    title: string;
    type: MockAssignment['type'];
    dueDateLabel: string;
    maxScore?: number;
    totalStudents?: number;
  }) => MockAssignment;
  gradeAssignment: (assignmentId: string, score: number, feedback?: string, status?: 'graded' | 'returned') => void;
  addOrUpdateNote: (lessonId: string, timestampLabel: string, content: string, noteId?: string) => void;
  deleteNote: (noteId: string) => void;
  submitLeaveRequest: (req: Omit<MockLeaveRequest, 'id' | 'status' | 'createdAt'>) => MockLeaveRequest;
  updateLeaveStatus: (leaveId: string, status: MockLeaveRequest['status']) => void;
  sendMessage: (conversationId: string, senderId: string, senderName: string, content: string) => void;
  markAllNotificationsRead: () => void;
}

export const useMockDbStore = create<MockDbStore>((set, get) => ({
  ...createInitialMockDb(),

  resetDb: () => set(createInitialMockDb()),

  addUser: (user) =>
    set((state) => ({
      users: [...state.users, user],
    })),

  updateUser: (userId, patch) =>
    set((state) => ({
      users: state.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
    })),

  joinClassByCode: (code) => {
    const normalized = code.trim().toUpperCase();
    const target = get().classes.find((c) => c.code.toUpperCase() === normalized);
    if (!target) return { status: 'not_found' };
    if (target.enrollmentStatus === 'joined') return { status: 'already_joined', cls: target };

    set((state) => ({
      classes: state.classes.map((c) =>
        c.id === target.id
          ? { ...c, enrollmentStatus: 'joined', studentCount: c.studentCount + 1 }
          : c
      ),
    }));

    return {
      status: 'joined',
      cls: { ...target, enrollmentStatus: 'joined', studentCount: target.studentCount + 1 },
    };
  },

  leaveClass: (classId) =>
    set((state) => ({
      classes: state.classes.map((c) =>
        c.id === classId
          ? { ...c, enrollmentStatus: 'not_joined', studentCount: Math.max(0, c.studentCount - 1) }
          : c
      ),
    })),

  createClass: ({ name, subject, semester, room, scheduleText }) => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const created: MockClass = {
      id: `cls-${Date.now()}`,
      code,
      name,
      subject,
      semester,
      lecturerId: 'lec-1',
      lecturerName: 'Cô Lý Quỳnh Trân',
      studentCount: 0,
      lessonCount: 0,
      completedLessons: 0,
      scheduleText: scheduleText || 'Thứ Hai · Thứ Tư · 07:30–08:15',
      room: room || 'Phòng A201',
      status: 'active',
      enrollmentStatus: 'joined',
      coverColor: '#2563eb',
    };
    set((state) => ({ classes: [created, ...state.classes] }));
    return created;
  },

  updateClass: (classId, patch) =>
    set((state) => ({
      classes: state.classes.map((c) => (c.id === classId ? { ...c, ...patch } : c)),
    })),

  archiveClass: (classId) =>
    set((state) => ({
      classes: state.classes.map((c) =>
        c.id === classId ? { ...c, status: 'archived' } : c
      ),
    })),

  createAnnouncement: (classId, authorName, title, content, scheduled, pinned) =>
    set((state) => ({
      announcements: [
        {
          id: `ann-${Date.now()}`,
          classId,
          authorName,
          authorRole: 'lecturer',
          title,
          content,
          createdAt: scheduled ? `Hẹn giờ · ${scheduled}` : 'Vừa xong',
          pinned: Boolean(pinned),
          comments: [],
        },
        ...state.announcements,
      ],
    })),

  createLesson: ({ classId, chapterTitle, title, type, scheduledLabel }) =>
    set((state) => ({
      lessons: [
        ...state.lessons,
        {
          id: `les-${Date.now()}`,
          classId,
          chapterTitle,
          order: state.lessons.length + 1,
          title,
          type,
          durationSeconds: 900,
          status: scheduledLabel ? 'locked' : 'unlocked',
          unlockAtLabel: scheduledLabel,
        },
      ],
    })),

  addComment: (announcementId, authorName, content) =>
    set((state) => ({
      announcements: state.announcements.map((a) =>
        a.id === announcementId
          ? {
              ...a,
              comments: [
                ...a.comments,
                {
                  id: `cmt-${Date.now()}`,
                  authorName,
                  content,
                  createdAt: 'Vừa xong',
                },
              ],
            }
          : a
      ),
    })),

  addOrUpdateNote: (lessonId, timestampLabel, content, noteId) =>
    set((state) => {
      if (noteId) {
        return {
          notes: state.notes.map((n) =>
            n.id === noteId ? { ...n, timestampLabel, content, updatedAt: 'Vừa xong' } : n
          ),
        };
      }
      return {
        notes: [
          {
            id: `note-${Date.now()}`,
            lessonId,
            timestampLabel,
            content,
            updatedAt: 'Vừa xong',
          },
          ...state.notes,
        ],
      };
    }),

  completeLesson: (lessonId) =>
    set((state) => ({
      lessons: state.lessons.map((l) =>
        l.id === lessonId ? { ...l, status: 'completed' } : l
      ),
    })),

  toggleLessonDownload: (lessonId) =>
    set((state) => ({
      lessons: state.lessons.map((l) =>
        l.id === lessonId ? { ...l, downloaded: !l.downloaded, sizeMb: l.sizeMb ?? 45 } : l
      ),
    })),

  submitAssignment: (assignmentId, _submissionText, score) =>
    set((state) => ({
      assignments: state.assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              status: score !== undefined ? 'graded' : 'submitted',
              score: score ?? a.score,
              submittedCount: a.submittedCount + 1,
            }
          : a
      ),
    })),

  createAssignment: ({ classId, className, title, type, dueDateLabel, maxScore = 10, totalStudents = 40 }) => {
    const created: MockAssignment = {
      id: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      classId,
      className,
      title,
      type,
      dueDateLabel,
      status: 'todo',
      maxScore,
      submittedCount: 0,
      totalStudents,
    };
    set((state) => ({ assignments: [created, ...state.assignments] }));
    return created;
  },

  gradeAssignment: (assignmentId, score, feedback, status = 'graded') =>
    set((state) => ({
      assignments: state.assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, score, feedback: feedback ?? a.feedback, status }
          : a
      ),
    })),

  deleteNote: (noteId) =>
    set((state) => ({
      notes: state.notes.filter((n) => n.id !== noteId),
    })),

  submitLeaveRequest: (req) => {
    const created: MockLeaveRequest = {
      ...req,
      id: `lv-${Date.now()}`,
      status: 'pending',
      createdAt: 'Vừa xong',
    };
    set((state) => ({ leaveRequests: [created, ...state.leaveRequests] }));
    return created;
  },

  updateLeaveStatus: (leaveId, status) =>
    set((state) => ({
      leaveRequests: state.leaveRequests.map((lv) =>
        lv.id === leaveId ? { ...lv, status } : lv
      ),
    })),

  sendMessage: (conversationId, senderId, senderName, content) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              messages: [
                ...conv.messages,
                {
                  id: `msg-${Date.now()}`,
                  senderId,
                  senderName,
                  content,
                  time: 'Vừa xong',
                },
              ],
            }
          : conv
      ),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
}));
