export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface LecturerStudentItem {
  id: string;
  name: string;
  studentCode: string;
  email: string;
  attendanceRate: number;
  gpa: number;
  submittedCount: number;
  totalAssignments: number;
  status: 'active' | 'pending';
  requestedAt?: string;
  riskLevel: 'normal' | 'warning';
  recentSubmissions: {
    id: string;
    title: string;
    status: 'graded' | 'submitted' | 'missing';
    score?: string;
    date: string;
  }[];
}

export interface AttendanceHistorySession {
  id: string;
  dateLabel: string;
  slotLabel: string;
  topic: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export interface LibraryDocumentItem {
  id: string;
  name: string;
  type: 'pdf' | 'video' | 'slides' | 'doc';
  sizeLabel: string;
  updatedAt: string;
  folder: string;
  usedInClasses: string[];
  pagesOrDuration: string;
  description: string;
}

export const INITIAL_CLASS_STUDENTS: LecturerStudentItem[] = [
  {
    id: 'stu-1',
    name: 'Nguyễn Minh Anh',
    studentCode: '23ITB042',
    email: 'anhnm.23itb@vku.udn.vn',
    attendanceRate: 94,
    gpa: 8.9,
    submittedCount: 8,
    totalAssignments: 8,
    status: 'active',
    riskLevel: 'normal',
    recentSubmissions: [
      { id: 'sub-1', title: 'Bài tập 03: Luồng Onboarding', status: 'graded', score: '9.2/10', date: '12/10/2026' },
      { id: 'sub-2', title: 'Quiz 02: Hệ thống lưới 8pt', status: 'graded', score: '8.5/10', date: '08/10/2026' },
      { id: 'sub-3', title: 'Thực hành Wireframe tuần 6', status: 'submitted', date: '14/10/2026' },
    ],
  },
  {
    id: 'stu-2',
    name: 'Trần Hoàng Nam',
    studentCode: '23ITB019',
    email: 'namth.23itb@vku.udn.vn',
    attendanceRate: 88,
    gpa: 8.1,
    submittedCount: 7,
    totalAssignments: 8,
    status: 'active',
    riskLevel: 'normal',
    recentSubmissions: [
      { id: 'sub-4', title: 'Bài tập 03: Luồng Onboarding', status: 'graded', score: '8.0/10', date: '12/10/2026' },
      { id: 'sub-5', title: 'Quiz 02: Hệ thống lưới 8pt', status: 'graded', score: '8.2/10', date: '08/10/2026' },
    ],
  },
  {
    id: 'stu-3',
    name: 'Lê Thảo Vy',
    studentCode: '23ITB067',
    email: 'vylt.23itb@vku.udn.vn',
    attendanceRate: 96,
    gpa: 9.3,
    submittedCount: 8,
    totalAssignments: 8,
    status: 'active',
    riskLevel: 'normal',
    recentSubmissions: [
      { id: 'sub-6', title: 'Bài tập 03: Luồng Onboarding', status: 'graded', score: '9.5/10', date: '11/10/2026' },
      { id: 'sub-7', title: 'Quiz 02: Hệ thống lưới 8pt', status: 'graded', score: '9.0/10', date: '08/10/2026' },
    ],
  },
  {
    id: 'stu-4',
    name: 'Phạm Đức Khang',
    studentCode: '23ITB088',
    email: 'khangpd.23itb@vku.udn.vn',
    attendanceRate: 68,
    gpa: 6.2,
    submittedCount: 5,
    totalAssignments: 8,
    status: 'active',
    riskLevel: 'warning',
    recentSubmissions: [
      { id: 'sub-8', title: 'Bài tập 03: Luồng Onboarding', status: 'missing', date: 'Quá hạn' },
      { id: 'sub-9', title: 'Quiz 02: Hệ thống lưới 8pt', status: 'graded', score: '6.5/10', date: '08/10/2026' },
    ],
  },
  {
    id: 'stu-5',
    name: 'Võ Ngọc Hân',
    studentCode: '23ITB104',
    email: 'hanvn.23itb@vku.udn.vn',
    attendanceRate: 90,
    gpa: 8.6,
    submittedCount: 8,
    totalAssignments: 8,
    status: 'active',
    riskLevel: 'normal',
    recentSubmissions: [
      { id: 'sub-10', title: 'Bài tập 03: Luồng Onboarding', status: 'graded', score: '8.8/10', date: '12/10/2026' },
    ],
  },
  {
    id: 'stu-6',
    name: 'Đặng Quốc Huy',
    studentCode: '23ITB115',
    email: 'huydq.23itb@vku.udn.vn',
    attendanceRate: 74,
    gpa: 6.9,
    submittedCount: 6,
    totalAssignments: 8,
    status: 'active',
    riskLevel: 'warning',
    recentSubmissions: [
      { id: 'sub-11', title: 'Bài tập 03: Luồng Onboarding', status: 'submitted', date: '13/10/2026' },
    ],
  },
  {
    id: 'stu-p1',
    name: 'Bùi Thanh Tùng',
    studentCode: '23ITB142',
    email: 'tungbt.23itb@vku.udn.vn',
    attendanceRate: 100,
    gpa: 0,
    submittedCount: 0,
    totalAssignments: 8,
    status: 'pending',
    requestedAt: 'Hôm nay · 09:12',
    riskLevel: 'normal',
    recentSubmissions: [],
  },
  {
    id: 'stu-p2',
    name: 'Huỳnh Bảo Ngọc',
    studentCode: '23ITB156',
    email: 'ngochb.23itb@vku.udn.vn',
    attendanceRate: 100,
    gpa: 0,
    submittedCount: 0,
    totalAssignments: 8,
    status: 'pending',
    requestedAt: 'Hôm qua · 20:45',
    riskLevel: 'normal',
    recentSubmissions: [],
  },
];

export const INITIAL_ATTENDANCE_HISTORY: AttendanceHistorySession[] = [
  {
    id: 'att-6',
    dateLabel: '14/10/2026',
    slotLabel: 'Tiết 1–2 · 07:30',
    topic: 'Buổi 6: Prototype & Micro-interaction',
    present: 38,
    absent: 1,
    late: 2,
    excused: 1,
    total: 42,
  },
  {
    id: 'att-5',
    dateLabel: '09/10/2026',
    slotLabel: 'Tiết 1–2 · 07:30',
    topic: 'Buổi 5: Design Tokens & Component Variants',
    present: 39,
    absent: 2,
    late: 1,
    excused: 0,
    total: 42,
  },
  {
    id: 'att-4',
    dateLabel: '07/10/2026',
    slotLabel: 'Tiết 3–4 · 18:00',
    topic: 'Buổi 4: Usability Testing & Heuristic Evaluation',
    present: 36,
    absent: 2,
    late: 2,
    excused: 2,
    total: 42,
  },
  {
    id: 'att-3',
    dateLabel: '02/10/2026',
    slotLabel: 'Tiết 1–2 · 07:30',
    topic: 'Buổi 3: User Flow & Information Architecture',
    present: 40,
    absent: 1,
    late: 1,
    excused: 0,
    total: 42,
  },
];

export const INITIAL_LIBRARY_DOCUMENTS: LibraryDocumentItem[] = [
  {
    id: 'doc-1',
    name: 'Slide_Chuong01_He_thong_luoi_8pt.pdf',
    type: 'pdf',
    sizeLabel: '4.2 MB',
    updatedAt: '12/10/2026',
    folder: 'Slide bài giảng',
    usedInClasses: ['Thiết kế giao diện UX01', 'Lập trình Di động React Native'],
    pagesOrDuration: '24 trang',
    description: 'Bộ slide giảng dạy nguyên tắc lưới 8pt, khoảng cách và tỷ lệ chữ cho ứng dụng di động.',
  },
  {
    id: 'doc-2',
    name: 'Video_Demo_AutoLayout_Figma.mp4',
    type: 'video',
    sizeLabel: '68.5 MB',
    updatedAt: '10/10/2026',
    folder: 'Video minh họa',
    usedInClasses: ['Thiết kế giao diện UX01'],
    pagesOrDuration: '09:12',
    description: 'Video quay màn hình thực hành Auto Layout, Constraints và Component Properties trên Figma.',
  },
  {
    id: 'doc-3',
    name: 'Rubric_Cham_Diem_Do_An_UXUI.docx',
    type: 'doc',
    sizeLabel: '1.1 MB',
    updatedAt: '08/10/2026',
    folder: 'Biểu mẫu & Rubric',
    usedInClasses: ['Thiết kế giao diện UX01'],
    pagesOrDuration: '4 trang',
    description: 'Tiêu chí đánh giá đồ án giữa kỳ gồm 5 nhóm tiêu chí: Research, Flow, UI System, Prototype, Báo cáo.',
  },
  {
    id: 'doc-4',
    name: 'Checklist_Usability_Testing_Mau.pdf',
    type: 'slides',
    sizeLabel: '2.8 MB',
    updatedAt: '05/10/2026',
    folder: 'Tài liệu tham khảo',
    usedInClasses: ['Thiết kế giao diện UX01', 'Nhập môn Trí tuệ Nhân tạo'],
    pagesOrDuration: '12 trang',
    description: 'Bảng câu hỏi phỏng vấn người dùng và kịch bản kiểm thử khả dụng cho sinh viên thực hành.',
  },
];

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}
