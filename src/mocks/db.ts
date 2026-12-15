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
  targetIds?: string[];
  dueDateLabel: string;
  submissionText?: string;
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

export interface MockMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  time: string;
  seen?: boolean;
  attachmentType?: 'image' | 'file';
  attachmentName?: string;
  failed?: boolean;
}

export interface MockConversation {
  id: string;
  classId?: string;
  type: 'direct' | 'group';
  participantIds: string[];
  title: string;
  studentId?: string;
  studentName?: string;
  lecturerName?: string;
  initials: string;
  subtitle: string;
  unreadForStudent: number;
  unreadForLecturer: number;
  chatDisabled?: boolean;
  pinnedTitle?: string;
  pinnedContent?: string;
  messages: MockMessage[];
}

export interface MockQaAnswer {
  id: string;
  authorName: string;
  authorRole: UserRole;
  initials: string;
  content: string;
  createdAt: string;
  helpfulCount: number;
  isHelpful?: boolean;
  isCorrect?: boolean;
}

export interface MockQaQuestion {
  id: string;
  lessonTitle: string;
  classLabel: string;
  authorName: string;
  initials: string;
  title: string;
  content: string;
  createdAt: string;
  answers: MockQaAnswer[];
}

export interface MockCalendarEvent {
  id: string;
  classId: string;
  lecturerId: string;
  day: number;
  month: number;
  year: number;
  dayLabel: string;
  classCode: string;
  classLabel: string;
  title: string;
  startTime: string;
  endTime: string;
  durationLabel: string;
  location: string;
  description: string;
  dotColor: string;
}

export interface MockNotification {
  id: string;
  targetRole: UserRole;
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
  qaQuestions: MockQaQuestion[];
  calendarEvents: MockCalendarEvent[];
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
        lecturerId: 'lec-2',
        lecturerName: 'TS. Lê Minh Quân',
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
      {
        id: 'lv-2',
        classId: 'cls-rn02',
        className: 'Lập trình Di động React Native',
        studentId: 'stu-2',
        studentName: 'Trần Gia Bảo',
        sessionDate: '18/10/2026',
        reason: 'Có lịch khám sức khỏe định kỳ theo giấy hẹn của bệnh viện.',
        status: 'pending',
        createdAt: '14/10/2026 · 09:05',
      },
    ],
    conversations: [
      {
        id: 'conv-1',
        classId: 'cls-ux01',
        type: 'direct',
        participantIds: ['lec-1', 'stu-1'],
        title: 'Nguyễn Minh Anh',
        studentId: 'stu-1',
        studentName: 'Nguyễn Minh Anh',
        lecturerName: 'ThS. Trần Quốc Bảo',
        initials: 'MA',
        subtitle: 'UX01 – Thiết kế giao diện UX01',
        unreadForStudent: 1,
        unreadForLecturer: 0,
        messages: [
          {
            id: 'msg-1',
            senderId: 'lec-1',
            senderName: 'ThS. Trần Quốc Bảo',
            content:
              'Minh Anh ơi, em nhớ hoàn thiện luồng Onboarding & Đăng nhập cho Bài tập 03 nhé. Em cần thầy góp ý phần nào?',
            time: '09:28',
          },
          {
            id: 'msg-2',
            senderId: 'stu-1',
            senderName: 'Nguyễn Minh Anh',
            content:
              'Em còn băn khoăn phần căn chỉnh lưới 8pt trên màn hình nhỏ ạ. Em gửi bản nháp thầy xem giúp em nhé.',
            time: '09:30',
          },
          {
            id: 'msg-3',
            senderId: 'stu-1',
            senderName: 'Nguyễn Minh Anh',
            content: 'Wireframe_Onboarding_MinhAnh.jpg',
            attachmentType: 'image',
            attachmentName: 'Wireframe_Onboarding_MinhAnh.jpg',
            time: '09:31',
          },
          {
            id: 'msg-4',
            senderId: 'lec-1',
            senderName: 'ThS. Trần Quốc Bảo',
            content: 'Huong_dan_Grid_8pt_UX01.pdf · 240 KB',
            attachmentType: 'file',
            attachmentName: 'Huong_dan_Grid_8pt_UX01.pdf · 240 KB',
            time: '09:32',
          },
          {
            id: 'msg-5',
            senderId: 'lec-1',
            senderName: 'ThS. Trần Quốc Bảo',
            content: 'Thầy đã xem qua bản nháp, chiều nay thầy gửi góp ý chi tiết cho em nhé.',
            time: '09:35',
            seen: true,
          },
        ],
      },
      {
        id: 'conv-2',
        classId: 'cls-ux01',
        type: 'group',
        participantIds: ['lec-1', 'stu-1', 'stu-2'],
        title: 'UX01 – Thiết kế giao diện UX01',
        initials: 'UX',
        subtitle: '42 sinh viên · ThS. Trần Quốc Bảo',
        unreadForStudent: 2,
        unreadForLecturer: 2,
        chatDisabled: false,
        pinnedTitle: 'Đã ghim · Kiểm tra giữa kỳ UX01',
        pinnedContent: 'Thứ Năm 15/10 · Ôn Chương 1–2 về Nguyên lý UX & Design System.',
        messages: [
          {
            id: 'msg-g1',
            senderId: 'lec-1',
            senderName: 'ThS. Trần Quốc Bảo',
            content:
              'Các em xem tài liệu ôn tập Design System & Component Variants. Chỗ nào chưa rõ, mình cùng trao đổi nhé!',
            time: '09:20',
          },
          {
            id: 'msg-g2',
            senderId: 'stu-1',
            senderName: 'Nguyễn Minh Anh',
            content: 'Em cảm ơn thầy ạ!',
            time: '09:25',
          },
          {
            id: 'msg-g3',
            senderId: 'stu-2',
            senderName: 'Trần Gia Bảo',
            content: 'Mình cùng ôn bài trước buổi kiểm tra nhé!',
            time: '09:30',
          },
        ],
      },
      {
        id: 'conv-3',
        classId: 'cls-ux01',
        type: 'direct',
        participantIds: ['lec-1', 'stu-2'],
        title: 'Trần Gia Bảo',
        studentId: 'stu-2',
        studentName: 'Trần Gia Bảo',
        lecturerName: 'ThS. Trần Quốc Bảo',
        initials: 'GB',
        subtitle: 'UX01 – Thiết kế giao diện UX01',
        unreadForStudent: 0,
        unreadForLecturer: 1,
        messages: [
          {
            id: 'msg-3a',
            senderId: 'stu-2',
            senderName: 'Trần Gia Bảo',
            content: 'Thầy ơi, thầy giúp em xem lại phần Prototype tương tác nhé?',
            time: '08:50',
          },
        ],
      },
      {
        id: 'conv-4',
        classId: 'cls-rn02',
        type: 'group',
        participantIds: ['lec-1', 'stu-1', 'stu-2'],
        title: 'RN02 – Lập trình Di động React Native',
        initials: 'RN',
        subtitle: '38 sinh viên · ThS. Trần Quốc Bảo',
        unreadForStudent: 0,
        unreadForLecturer: 0,
        chatDisabled: false,
        pinnedTitle: 'Đã ghim · Thực hành phòng Lab A305',
        pinnedContent: 'Thứ Sáu 16/10 · Chuẩn bị sẵn Expo Go để chạy thử bài tập.',
        messages: [
          {
            id: 'msg-4a',
            senderId: 'lec-1',
            senderName: 'ThS. Trần Quốc Bảo',
            content: 'Các em xem trước tài liệu Expo Router và trạng thái mạng trước giờ thực hành nhé.',
            time: 'Hôm qua',
          },
        ],
      },
    ],
    qaQuestions: [
      {
        id: 'qa-1',
        lessonTitle: 'Bài 02 · Thiết kế Component & Variants',
        classLabel: 'UX01 – Thiết kế giao diện UX01',
        authorName: 'Nguyễn Minh Anh',
        initials: 'MA',
        title: 'Khi nào nên dùng Auto Layout thay vì Constraints cố định?',
        content:
          'Khi thiết kế thẻ khóa học có tiêu đề dài 1–2 dòng, em nên cấu hình Auto Layout như thế nào để không bị tràn khung ạ?',
        createdAt: '14/10 · 08:30',
        answers: [
          {
            id: 'ans-1',
            authorName: 'ThS. Trần Quốc Bảo',
            authorRole: 'lecturer',
            initials: 'TB',
            content:
              'Với card có chiều cao linh hoạt theo nội dung, em dùng Auto Layout dọc (Vertical) kèm Fill container cho text và Hug contents cho card. Chỉ dùng Constraints khi đặt phần tử trang trí cố định theo góc.',
            createdAt: '14/10/2026 · 08:45',
            helpfulCount: 8,
            isCorrect: true,
          },
          {
            id: 'ans-2',
            authorName: 'Trần Gia Bảo',
            authorRole: 'student',
            initials: 'GB',
            content:
              'Bạn nhớ set thêm min-width hoặc truncate 2 dòng để card giữa các màn hình iPhone SE và Pro Max vẫn cân đối nhé.',
            createdAt: '14/10/2026 · 09:00',
            helpfulCount: 3,
          },
        ],
      },
      {
        id: 'qa-2',
        lessonTitle: 'Bài 02 · Thiết kế Component & Variants',
        classLabel: 'UX01 – Thiết kế giao diện UX01',
        authorName: 'Trần Gia Bảo',
        initials: 'GB',
        title: 'Cách đặt tên Design Tokens màu semantic cho dễ map sang NativeWind?',
        content: 'Em đang phân vân giữa đặt theo màu gốc (blue-600) hay theo vai trò (primary, surface).',
        createdAt: '14/10 · 09:10',
        answers: [],
      },
      {
        id: 'qa-3',
        lessonTitle: 'Bài 02 · Thiết kế Component & Variants',
        classLabel: 'UX01 – Thiết kế giao diện UX01',
        authorName: 'Phạm Ngọc Hà',
        initials: 'NH',
        title: 'Có cần tách Variant riêng cho trạng thái Disabled của nút không?',
        content: 'Nếu chỉ giảm opacity xuống 50% thì nên tạo Variant hay chỉnh trực tiếp trên instance ạ?',
        createdAt: '13/10 · 20:15',
        answers: [],
      },
    ],
    calendarEvents: [
      {
        id: 'ev-1',
        classId: 'cls-ux01',
        lecturerId: 'lec-1',
        day: 14,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Tư, 14/10/2026',
        classCode: 'UX01',
        classLabel: 'UX01 – Thiết kế giao diện UX01',
        title: 'Thiết kế giao diện UX01 · Buổi 07',
        startTime: '18:00',
        endTime: '19:30',
        durationLabel: '90 phút',
        location: 'Phòng B204',
        description: 'Thực hành Tư duy thiết kế, Component & Variants trên Figma.',
        dotColor: '#2563eb',
      },
      {
        id: 'ev-2',
        classId: 'cls-rn02',
        lecturerId: 'lec-1',
        day: 14,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Tư, 14/10/2026',
        classCode: 'RN02',
        classLabel: 'RN02 – Lập trình Di động React Native',
        title: 'Hướng dẫn thực hành React Native · RN02',
        startTime: '09:20',
        endTime: '10:50',
        durationLabel: '90 phút',
        location: 'Phòng Lab A305',
        description: 'Xây dựng điều hướng Expo Router và xử lý trạng thái tải dữ liệu.',
        dotColor: '#38bdf8',
      },
      {
        id: 'ev-3',
        classId: 'cls-ux01',
        lecturerId: 'lec-1',
        day: 16,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Sáu, 16/10/2026',
        classCode: 'UX01',
        classLabel: 'UX01 – Thiết kế giao diện UX01',
        title: 'Kiểm tra giữa kỳ · UX01',
        startTime: '08:00',
        endTime: '09:30',
        durationLabel: '90 phút',
        location: 'Phòng B204',
        description: 'Nội dung Chương 1–2: Nguyên lý UX, hệ thống lưới 8pt & Design System.',
        dotColor: '#2563eb',
      },
      {
        id: 'ev-4',
        classId: 'cls-rn02',
        lecturerId: 'lec-1',
        day: 21,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Tư, 21/10/2026',
        classCode: 'RN02',
        classLabel: 'RN02 – Lập trình Di động React Native',
        title: 'Review đồ án giữa kỳ · RN02',
        startTime: '08:00',
        endTime: '09:45',
        durationLabel: '105 phút',
        location: 'Phòng Lab A305',
        description: 'Trình bày tiến độ ứng dụng mobile và góp ý tối ưu hiệu năng.',
        dotColor: '#38bdf8',
      },
    ],
    notifications: [
      {
        id: 'noti-stu-1',
        targetRole: 'student',
        title: 'Bài tập sắp đến hạn',
        body: 'Bài tập 03: Thiết kế luồng Onboarding sẽ đóng lúc 23:59 hôm nay.',
        time: '15 phút trước',
        read: false,
        category: 'assignment',
      },
      {
        id: 'noti-stu-2',
        targetRole: 'student',
        title: 'Thông báo mới từ UX01',
        body: 'ThS. Trần Quốc Bảo vừa đăng lịch nộp bài tuần 6.',
        time: '1 giờ trước',
        read: false,
        category: 'class',
      },
      {
        id: 'noti-stu-3',
        targetRole: 'student',
        title: 'Đã có điểm bài tập',
        body: 'Bài tập 02 môn React Native đã được chấm: 9.2/10.',
        time: 'Hôm qua',
        read: true,
        category: 'grade',
      },
      {
        id: 'noti-lec-1',
        targetRole: 'lecturer',
        title: 'Đơn xin nghỉ mới cần duyệt',
        body: 'Nguyễn Minh Anh (UX01) vừa gửi đơn xin nghỉ buổi học ngày 16/10/2026.',
        time: '10 phút trước',
        read: false,
        category: 'class',
      },
      {
        id: 'noti-lec-2',
        targetRole: 'lecturer',
        title: 'Bài nộp mới chờ chấm',
        body: 'Lớp UX01 đã có 34/42 sinh viên nộp Bài tập 03: Thiết kế luồng Onboarding.',
        time: '45 phút trước',
        read: false,
        category: 'assignment',
      },
      {
        id: 'noti-lec-3',
        targetRole: 'lecturer',
        title: 'Cảnh báo sinh viên cần hỗ trợ',
        body: 'Có 3 sinh viên lớp UX01 giảm điểm hoặc thiếu bài tập tuần này.',
        time: 'Hôm qua',
        read: true,
        category: 'system',
      },
    ],
  };
}

interface MockDbStore extends MockDbSnapshot {
  studentId: string;
  studentViews: Record<string, Pick<MockDbSnapshot, 'classes' | 'lessons' | 'notes' | 'assignments'>>;
  selectStudent: (id: string) => void;
  attendance: Record<string, Record<string, 'present' | 'absent' | 'late' | 'excused'>>;
  resetDb: () => void;
  addUser: (user: MockUser) => void;
  updateUser: (userId: string, patch: Partial<MockUser>) => void;
  joinClassByCode: (code: string) => {
    status: 'joined' | 'pending' | 'already_joined' | 'not_found';
    cls?: MockClass;
  };
  leaveClass: (classId: string) => void;
  createClass: (input: {
    name: string;
    subject: string;
    semester: string;
    room: string;
    scheduleText?: string;
    lecturerId?: string;
    lecturerName?: string;
  }) => MockClass;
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
    targetIds?: string[];
  dueDateLabel: string;
    maxScore?: number;
    totalStudents?: number;
  }) => MockAssignment;
  gradeAssignment: (assignmentId: string, score: number, feedback?: string, status?: 'graded' | 'returned', studentId?: string) => void;
  addOrUpdateNote: (lessonId: string, timestampLabel: string, content: string, noteId?: string) => void;
  deleteNote: (noteId: string) => void;
  submitLeaveRequest: (req: Omit<MockLeaveRequest, 'id' | 'status' | 'createdAt'>) => MockLeaveRequest;
  updateLeaveStatus: (leaveId: string, status: MockLeaveRequest['status']) => void;
  sendMessage: (
    conversationId: string,
    senderId: string,
    senderName: string,
    content: string,
    options?: { attachmentType?: 'image' | 'file'; attachmentName?: string; failed?: boolean }
  ) => void;
  retryMessage: (conversationId: string, messageId: string) => void;
  deleteMessage: (conversationId: string, messageId: string) => void;
  markConversationRead: (conversationId: string, role?: UserRole) => void;
  toggleGroupChatDisabled: (conversationId: string) => void;
  pinGroupMessage: (conversationId: string, title: string, content: string) => void;
  addQaQuestion: (input: {
    lessonTitle: string;
    classLabel: string;
    authorName: string;
    initials: string;
    title: string;
    content: string;
  }) => MockQaQuestion;
  addQaAnswer: (
    questionId: string,
    input: { authorName: string; authorRole: UserRole; initials: string; content: string }
  ) => void;
  toggleQaAnswerHelpful: (questionId: string, answerId: string) => void;
  markQaAnswerCorrect: (questionId: string, answerId: string) => void;
  addCalendarEvent: (event: Omit<MockCalendarEvent, 'id'>) => MockCalendarEvent;
  updateCalendarEvent: (eventId: string, patch: Partial<Omit<MockCalendarEvent, 'id'>>) => void;
  markAllNotificationsRead: (role?: UserRole) => void;
}

export const useMockDbStore = create<MockDbStore>((set, get) => ({
  ...createInitialMockDb(),

  studentId: 'stu-1',
  studentViews: {},
  attendance: {},
  resetDb: () => set({ ...createInitialMockDb(), studentId: 'stu-1', studentViews: {}, attendance: {} }),
  selectStudent: (id) => set((s) => {
    if (id === s.studentId) return s;
    const { classes, lessons, notes, assignments } = s;
    const view = s.studentViews[id];
    return {
      studentId: id,
      studentViews: { ...s.studentViews, [s.studentId]: { classes, lessons, notes, assignments } },
      classes: classes.map(c => {
        const saved = view?.classes.find(x => x.id === c.id);
        return { ...c, enrollmentStatus: saved?.enrollmentStatus ?? 'not_joined', completedLessons: saved?.completedLessons ?? 0 };
      }),
      lessons: lessons.map(l => view?.lessons.find(x => x.id === l.id) ?? {
        ...l, status: l.status === 'locked' ? 'locked' : 'unlocked', downloaded: false,
      }),
      notes: view?.notes ?? [],
      assignments: assignments.map(a => {
        const saved = view?.assignments.find(x => x.id === a.id);
        return { ...a, status: saved?.status ?? 'todo', submissionText: saved?.submissionText,
          score: saved?.score, feedback: saved?.feedback };
      }),
    };
  }),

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

  createClass: ({ name, subject, semester, room, scheduleText, lecturerId, lecturerName }) => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const defaultLecturer = get().users.find((u) => u.role === 'lecturer');
    const created: MockClass = {
      id: `cls-${Date.now()}`,
      code,
      name,
      subject,
      semester,
      lecturerId: lecturerId ?? defaultLecturer?.id ?? 'lec-1',
      lecturerName: lecturerName ?? defaultLecturer?.fullName ?? 'ThS. Trần Quốc Bảo',
      studentCount: 0,
      lessonCount: 0,
      completedLessons: 0,
      scheduleText: scheduleText || 'Thứ Hai · Thứ Tư · 18:00–19:30',
      room: room || 'Phòng B204',
      status: 'active',
      enrollmentStatus: 'not_joined',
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

  submitAssignment: (assignmentId, submissionText, score) =>
    set((state) => ({
      assignments: state.assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              submissionText,
              status: score !== undefined ? 'graded' : 'submitted',
              score: score ?? a.score,
              submittedCount: a.submittedCount + (a.submissionText !== undefined || a.status === 'graded' || a.status === 'submitted' ? 0 : 1),
            }
          : a
      ),
    })),

  createAssignment: ({ targetIds, classId, className, title, type, dueDateLabel, maxScore = 10, totalStudents = 40 }) => {
    const created: MockAssignment = {
      targetIds,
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

  gradeAssignment: (assignmentId, score, feedback, status = 'graded', studentId) =>
    set((state) => {
      const update = (items: MockAssignment[]) => items.map(a =>
        a.id === assignmentId ? { ...a, score, feedback, status } : a);
      if (!studentId || studentId === state.studentId) return { assignments: update(state.assignments) };
      const view = state.studentViews[studentId];
      if (!view) return state;
      return { studentViews: { ...state.studentViews,
        [studentId]: { ...view, assignments: update(view.assignments) } } };
    }),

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

  sendMessage: (conversationId, senderId, senderName, content, options) =>
    set((state) => {
      const isFromLecturer = senderId.startsWith('lec-');
      return {
        conversations: state.conversations.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                unreadForStudent:
                  !options?.failed && isFromLecturer
                    ? conv.unreadForStudent + 1
                    : conv.unreadForStudent,
                unreadForLecturer:
                  !options?.failed && !isFromLecturer
                    ? conv.unreadForLecturer + 1
                    : conv.unreadForLecturer,
                messages: [
                  ...conv.messages,
                  {
                    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                    senderId,
                    senderName,
                    content,
                    time: 'Vừa xong',
                    seen: !options?.failed,
                    attachmentType: options?.attachmentType,
                    attachmentName: options?.attachmentName,
                    failed: options?.failed,
                  },
                ],
              }
            : conv
        ),
      };
    }),

  retryMessage: (conversationId, messageId) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              messages: conv.messages.map((m) =>
                m.id === messageId ? { ...m, failed: false, seen: true, time: 'Vừa xong' } : m
              ),
            }
          : conv
      ),
    })),

  deleteMessage: (conversationId, messageId) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === conversationId
          ? { ...conv, messages: conv.messages.filter((m) => m.id !== messageId) }
          : conv
      ),
    })),

  markConversationRead: (conversationId, role) =>
    set((state) => ({
      conversations: state.conversations.map((conv) => {
        if (conv.id !== conversationId) return conv;
        if (role === 'student') return { ...conv, unreadForStudent: 0 };
        if (role === 'lecturer') return { ...conv, unreadForLecturer: 0 };
        return { ...conv, unreadForStudent: 0, unreadForLecturer: 0 };
      }),
    })),

  toggleGroupChatDisabled: (conversationId) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === conversationId ? { ...conv, chatDisabled: !conv.chatDisabled } : conv
      ),
    })),

  pinGroupMessage: (conversationId, title, content) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === conversationId
          ? { ...conv, pinnedTitle: title, pinnedContent: content }
          : conv
      ),
    })),

  addQaQuestion: (input) => {
    const created: MockQaQuestion = {
      id: `qa-${Date.now()}`,
      ...input,
      createdAt: 'Vừa xong',
      answers: [],
    };
    set((state) => ({ qaQuestions: [created, ...state.qaQuestions] }));
    return created;
  },

  addQaAnswer: (questionId, input) =>
    set((state) => ({
      qaQuestions: state.qaQuestions.map((q) =>
        q.id === questionId
          ? {
              ...q,
              answers: [
                ...q.answers,
                {
                  id: `ans-${Date.now()}`,
                  ...input,
                  createdAt: 'Vừa xong',
                  helpfulCount: 0,
                  isCorrect: false,
                },
              ],
            }
          : q
      ),
    })),

  toggleQaAnswerHelpful: (questionId, answerId) =>
    set((state) => ({
      qaQuestions: state.qaQuestions.map((q) =>
        q.id === questionId
          ? {
              ...q,
              answers: q.answers.map((a) =>
                a.id === answerId
                  ? {
                      ...a,
                      isHelpful: !a.isHelpful,
                      helpfulCount: a.isHelpful
                        ? Math.max(0, a.helpfulCount - 1)
                        : a.helpfulCount + 1,
                    }
                  : a
              ),
            }
          : q
      ),
    })),

  markQaAnswerCorrect: (questionId, answerId) =>
    set((state) => ({
      qaQuestions: state.qaQuestions.map((q) =>
        q.id === questionId
          ? {
              ...q,
              answers: q.answers.map((a) => ({
                ...a,
                isCorrect: a.id === answerId ? !a.isCorrect : false,
              })),
            }
          : q
      ),
    })),

  addCalendarEvent: (event) => {
    const created: MockCalendarEvent = {
      ...event,
      id: `ev-${Date.now()}`,
    };
    set((state) => ({ calendarEvents: [...state.calendarEvents, created] }));
    return created;
  },

  updateCalendarEvent: (eventId, patch) =>
    set((state) => ({
      calendarEvents: state.calendarEvents.map((e) =>
        e.id === eventId ? { ...e, ...patch } : e
      ),
    })),

  markAllNotificationsRead: (role) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        !role || n.targetRole === role ? { ...n, read: true } : n
      ),
    })),
}));
