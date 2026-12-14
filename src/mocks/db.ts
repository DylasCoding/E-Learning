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
  type: 'direct' | 'group';
  title: string;
  studentName?: string;
  lecturerName?: string;
  initials: string;
  subtitle: string;
  unreadCount: number;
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
        title: 'Nguyễn Minh Anh',
        studentName: 'Nguyễn Minh Anh',
        lecturerName: 'Cô Lý Quỳnh Trân',
        initials: 'MA',
        subtitle: 'MAT101.01 – Toán cao cấp',
        unreadCount: 2,
        messages: [
          {
            id: 'msg-1',
            senderId: 'lec-1',
            senderName: 'Cô Trân',
            content:
              'Minh Anh ơi, em còn thiếu bài Khảo sát hàm số và Bài tập đồ thị parabol. Em cần cô hỗ trợ phần nào?',
            time: '09:28',
          },
          {
            id: 'msg-2',
            senderId: 'stu-1',
            senderName: 'Nguyễn Minh Anh',
            content: 'Em chưa hiểu cách tìm tọa độ đỉnh ạ. Em sẽ nộp đủ 2 bài còn thiếu.',
            time: '09:30',
          },
          {
            id: 'msg-3',
            senderId: 'stu-1',
            senderName: 'Nguyễn Minh Anh',
            content: 'Bai_lam_Minh_Anh.jpg',
            attachmentType: 'image',
            attachmentName: 'Bai_lam_Minh_Anh.jpg',
            time: '09:31',
          },
          {
            id: 'msg-4',
            senderId: 'lec-1',
            senderName: 'Cô Trân',
            content: 'Huong_dan_ham_so.pdf · 240 KB',
            attachmentType: 'file',
            attachmentName: 'Huong_dan_ham_so.pdf · 240 KB',
            time: '09:32',
          },
          {
            id: 'msg-5',
            senderId: 'lec-1',
            senderName: 'Cô Trân',
            content: 'Cô sẽ xem và góp ý cho em nhé.',
            time: '09:35',
            seen: true,
          },
        ],
      },
      {
        id: 'conv-2',
        type: 'group',
        title: 'MAT101.01 – Toán cao cấp',
        initials: 'MAT',
        subtitle: '40 sinh viên · Cô Trân',
        unreadCount: 4,
        chatDisabled: false,
        pinnedTitle: 'Đã ghim · Kiểm tra giữa kỳ',
        pinnedContent: 'Thứ Sáu 16/10 · Ôn bài 1–5, mang máy tính.',
        messages: [
          {
            id: 'msg-g1',
            senderId: 'lec-1',
            senderName: 'Cô Trân',
            content: 'Các em xem phiếu ôn tập Hàm số bậc hai. Chỗ nào chưa rõ, mình cùng hỏi đáp nhé!',
            time: '09:20',
          },
          {
            id: 'msg-g2',
            senderId: 'stu-1',
            senderName: 'Nguyễn Minh Anh',
            content: 'Em cảm ơn cô ạ!',
            time: '09:25',
          },
          {
            id: 'msg-g3',
            senderId: 'stu-2',
            senderName: 'Trần Gia Bảo',
            content: 'Mình cùng ôn bài nhé!',
            time: '09:30',
          },
        ],
      },
      {
        id: 'conv-3',
        type: 'direct',
        title: 'Trần Gia Bảo',
        studentName: 'Trần Gia Bảo',
        lecturerName: 'ThS. Trần Quốc Bảo',
        initials: 'GB',
        subtitle: 'MAT101.01 – Toán cao cấp',
        unreadCount: 1,
        messages: [
          {
            id: 'msg-3a',
            senderId: 'stu-2',
            senderName: 'Trần Gia Bảo',
            content: 'Cô giúp em ôn lại phần đồ thị nhé?',
            time: '08:50',
          },
        ],
      },
      {
        id: 'conv-4',
        type: 'group',
        title: 'PHY101.02 – Vật lý đại cương',
        initials: 'PHY',
        subtitle: '38 sinh viên · Cô Trân',
        unreadCount: 0,
        chatDisabled: false,
        pinnedTitle: 'Đã ghim · Thực hành phòng Lab B102',
        pinnedContent: 'Thứ Năm 15/10 · Mang theo phiếu báo cáo thí nghiệm.',
        messages: [
          {
            id: 'msg-4a',
            senderId: 'lec-1',
            senderName: 'Cô Trân',
            content: 'Cô Trân: Các em xem phiếu ôn tập nhé.',
            time: 'Hôm qua',
          },
        ],
      },
    ],
    qaQuestions: [
      {
        id: 'qa-1',
        lessonTitle: '07. Hàm số bậc hai',
        classLabel: 'MAT101.01 – Toán cao cấp',
        authorName: 'Nguyễn Minh Anh',
        initials: 'MA',
        title: 'Vì sao hoành độ đỉnh là x = -b/(2a)?',
        content:
          'Với y = ax² + bx + c, em chưa hiểu vì sao công thức này cho ra tọa độ đỉnh của parabol ạ.',
        createdAt: '14/10 · 08:30',
        answers: [
          {
            id: 'ans-1',
            authorName: 'Cô Trân',
            authorRole: 'lecturer',
            initials: 'LT',
            content:
              'Ta viết lại: y = a(x + b/(2a))² + c - b²/(4a). Khi x = -b/(2a), biểu thức bình phương bằng 0. Đó là hoành độ đỉnh; thay x vào hàm số để tìm tung độ nhé.',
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
              'Bạn thử với y = x² - 4x + 3 nhé. Đỉnh có x = 2 và y = -1, vẽ đồ thị sẽ thấy rất rõ.',
            createdAt: '14/10/2026 · 09:00',
            helpfulCount: 3,
          },
        ],
      },
      {
        id: 'qa-2',
        lessonTitle: '07. Hàm số bậc hai',
        classLabel: 'MAT101.01 – Toán cao cấp',
        authorName: 'Trần Gia Bảo',
        initials: 'GB',
        title: 'Khi a < 0, hàm số đồng biến ở đâu?',
        content: 'Em còn nhầm khoảng đồng biến và nghịch biến khi hệ số a âm.',
        createdAt: '14/10 · 09:10',
        answers: [],
      },
      {
        id: 'qa-3',
        lessonTitle: '07. Hàm số bậc hai',
        classLabel: 'MAT101.01 – Toán cao cấp',
        authorName: 'Phạm Ngọc Hà',
        initials: 'NH',
        title: 'Cách tìm GTLN trên đoạn [m, n]?',
        content: 'Nếu hoành độ đỉnh nằm ngoài đoạn [m, n] thì ta chỉ cần xét hai đầu mút đúng không ạ?',
        createdAt: '13/10 · 20:15',
        answers: [],
      },
    ],
    calendarEvents: [
      {
        id: 'ev-1',
        day: 14,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Tư, 14/10/2026',
        classCode: 'MAT101.01',
        classLabel: 'MAT101.01 – Toán cao cấp',
        title: 'Toán cao cấp · MAT101.01',
        startTime: '07:30',
        endTime: '08:15',
        durationLabel: '45 phút',
        location: 'Phòng A201',
        description: 'Bài 07: Hàm số bậc hai và khảo sát đồ thị parabol.',
        dotColor: '#2563eb',
      },
      {
        id: 'ev-2',
        day: 14,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Tư, 14/10/2026',
        classCode: 'PHY101.02',
        classLabel: 'PHY101.02 – Vật lý đại cương',
        title: 'Vật lý đại cương · PHY101.02',
        startTime: '09:20',
        endTime: '10:05',
        durationLabel: '45 phút',
        location: 'Phòng B102',
        description: 'Dao động điều hòa và bài tập vận dụng.',
        dotColor: '#38bdf8',
      },
      {
        id: 'ev-3',
        day: 16,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Sáu, 16/10/2026',
        classCode: 'MAT101.01',
        classLabel: 'MAT101.01 – Toán cao cấp',
        title: 'Kiểm tra giữa kỳ',
        startTime: '07:30',
        endTime: '08:15',
        durationLabel: '45 phút',
        location: 'Phòng A201',
        description: 'Chương Hàm số. Ôn bài 1–5 và mang máy tính.',
        dotColor: '#2563eb',
      },
      {
        id: 'ev-4',
        day: 21,
        month: 10,
        year: 2026,
        dayLabel: 'Thứ Tư, 21/10/2026',
        classCode: 'MAT101.01',
        classLabel: 'MAT101.01 – Toán cao cấp',
        title: 'Chữa phiếu bài tập Chương 2',
        startTime: '07:30',
        endTime: '08:15',
        durationLabel: '45 phút',
        location: 'Phòng A201',
        description: 'Giải đáp các câu hỏi khó và ôn tập đạo hàm.',
        dotColor: '#2563eb',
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
  sendMessage: (
    conversationId: string,
    senderId: string,
    senderName: string,
    content: string,
    options?: { attachmentType?: 'image' | 'file'; attachmentName?: string; failed?: boolean }
  ) => void;
  retryMessage: (conversationId: string, messageId: string) => void;
  deleteMessage: (conversationId: string, messageId: string) => void;
  markConversationRead: (conversationId: string) => void;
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

  sendMessage: (conversationId, senderId, senderName, content, options) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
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
    })),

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

  markConversationRead: (conversationId) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
      ),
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

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
}));
