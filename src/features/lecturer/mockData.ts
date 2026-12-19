export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface LecturerStudentItem {
  id: string;
  name: string;
  studentCode: string;
  email: string;
  attendanceRate: number;
  attendedSessions: number;
  totalSessions: number;
  gpa: number;
  gpaNote: string;
  missingAssignments: number;
  submittedCount: number;
  totalAssignments: number;
  status: 'active' | 'pending';
  requestedAt?: string;
  riskLevel: 'normal' | 'warning';
  privateNote: string;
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
  orderLabel: string;
  /** Calendar month number as text, e.g. '10'. */
  month: string;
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
  type: 'pdf' | 'video' | 'doc';
  sizeLabel: string;
  sizeMb: number;
  updatedAt: string;
  subtitle: string;
  folder: string;
  formatLabel: string;
  pagesOrDuration: string;
  usedInClasses: string[];
  description: string;
}

export interface LibraryFolderItem {
  id: string;
  name: string;
}

export const INITIAL_CLASS_STUDENTS: LecturerStudentItem[] = [
  {
    id: 'stu-1',
    name: 'Nguyễn Minh Anh',
    studentCode: 'SV001',
    email: 'minhanh@truong.vn',
    attendanceRate: 92,
    attendedSessions: 23,
    totalSessions: 25,
    gpa: 8.5,
    gpaNote: 'Tiến bộ đều',
    missingAssignments: 2,
    submittedCount: 8,
    totalAssignments: 10,
    status: 'active',
    riskLevel: 'normal',
    privateNote: 'Minh Anh tích cực phát biểu. Cần luyện thêm phần vận dụng hàm số bậc hai.',
    recentSubmissions: [
      { id: 'sub-1', title: 'Bài tập 03: Luồng Onboarding', status: 'graded', score: '9.2/10', date: '12/10/2026' },
      { id: 'sub-2', title: 'Quiz 02: Hệ thống lưới 8pt', status: 'graded', score: '8.5/10', date: '08/10/2026' },
      { id: 'sub-3', title: 'Thực hành Wireframe tuần 6', status: 'submitted', date: '14/10/2026' },
    ],
  },
  {
    id: 'stu-2',
    name: 'Trần Gia Bảo',
    studentCode: 'SV002',
    email: 'giabao@truong.vn',
    attendanceRate: 88,
    attendedSessions: 22,
    totalSessions: 25,
    gpa: 8.1,
    gpaNote: 'Ổn định',
    missingAssignments: 1,
    submittedCount: 9,
    totalAssignments: 10,
    status: 'active',
    riskLevel: 'normal',
    privateNote: 'Cẩn thận khi trình bày bài tập nhóm.',
    recentSubmissions: [
      { id: 'sub-4', title: 'Bài tập 03: Luồng Onboarding', status: 'graded', score: '8.0/10', date: '12/10/2026' },
      { id: 'sub-5', title: 'Quiz 02: Hệ thống lưới 8pt', status: 'graded', score: '8.2/10', date: '08/10/2026' },
    ],
  },
  {
    id: 'stu-3',
    name: 'Lê Hoàng Nam',
    studentCode: 'SV003',
    email: 'nam@truong.vn',
    attendanceRate: 96,
    attendedSessions: 24,
    totalSessions: 25,
    gpa: 9.2,
    gpaNote: 'Xuất sắc',
    missingAssignments: 0,
    submittedCount: 10,
    totalAssignments: 10,
    status: 'active',
    riskLevel: 'normal',
    privateNote: 'Hoàn thành bài đúng hạn, hỗ trợ tốt các bạn trong nhóm.',
    recentSubmissions: [
      { id: 'sub-6', title: 'Bài tập 03: Luồng Onboarding', status: 'graded', score: '9.5/10', date: '11/10/2026' },
    ],
  },
  {
    id: 'stu-4',
    name: 'Phạm Ngọc Hà',
    studentCode: 'SV004',
    email: 'ngocha@truong.vn',
    attendanceRate: 76,
    attendedSessions: 19,
    totalSessions: 25,
    gpa: 6.4,
    gpaNote: 'Cần theo dõi',
    missingAssignments: 3,
    submittedCount: 7,
    totalAssignments: 10,
    status: 'active',
    riskLevel: 'warning',
    privateNote: 'Cần nhắc nhở nộp bài đầy đủ trước kỳ kiểm tra giữa kỳ.',
    recentSubmissions: [
      { id: 'sub-8', title: 'Bài tập 03: Luồng Onboarding', status: 'missing', date: 'Quá hạn' },
    ],
  },
  {
    id: 'stu-5',
    name: 'Vũ Đức Huy',
    studentCode: 'SV005',
    email: 'duchuy@truong.vn',
    attendanceRate: 90,
    attendedSessions: 22,
    totalSessions: 25,
    gpa: 8.4,
    gpaNote: 'Tiến bộ đều',
    missingAssignments: 1,
    submittedCount: 9,
    totalAssignments: 10,
    status: 'active',
    riskLevel: 'normal',
    privateNote: 'Chăm chỉ, hỏi bài chủ động sau giờ học.',
    recentSubmissions: [],
  },
  {
    id: 'stu-p1',
    name: 'Nguyễn Hải Yến',
    studentCode: 'SV041',
    email: 'haiyen@truong.vn',
    attendanceRate: 100,
    attendedSessions: 0,
    totalSessions: 0,
    gpa: 0,
    gpaNote: 'Mới tham gia',
    missingAssignments: 0,
    submittedCount: 0,
    totalAssignments: 0,
    status: 'pending',
    requestedAt: 'Yêu cầu hôm nay · 07:15',
    riskLevel: 'normal',
    privateNote: '',
    recentSubmissions: [],
  },
  {
    id: 'stu-p2',
    name: 'Trịnh Đức Anh',
    studentCode: 'SV042',
    email: 'ducanh@truong.vn',
    attendanceRate: 100,
    attendedSessions: 0,
    totalSessions: 0,
    gpa: 0,
    gpaNote: 'Mới tham gia',
    missingAssignments: 0,
    submittedCount: 0,
    totalAssignments: 0,
    status: 'pending',
    requestedAt: 'Yêu cầu hôm nay · 08:15',
    riskLevel: 'normal',
    privateNote: '',
    recentSubmissions: [],
  },
  {
    id: 'stu-p3',
    name: 'Đỗ Khánh Linh',
    studentCode: 'SV043',
    email: 'khanhlinh@truong.vn',
    attendanceRate: 100,
    attendedSessions: 0,
    totalSessions: 0,
    gpa: 0,
    gpaNote: 'Mới tham gia',
    missingAssignments: 0,
    submittedCount: 0,
    totalAssignments: 0,
    status: 'pending',
    requestedAt: 'Yêu cầu hôm qua · 20:10',
    riskLevel: 'normal',
    privateNote: '',
    recentSubmissions: [],
  },
];

export const INITIAL_ATTENDANCE_HISTORY: AttendanceHistorySession[] = [
  {
    id: 'att-01',
    orderLabel: '01',
    month: '10',
    dateLabel: '14/10 · Thứ Tư',
    slotLabel: '07:30–08:15 · Đã lưu',
    topic: 'Hàm số bậc hai',
    present: 36,
    absent: 2,
    late: 1,
    excused: 1,
    total: 40,
  },
  {
    id: 'att-02',
    orderLabel: '02',
    month: '10',
    dateLabel: '12/10 · Thứ Hai',
    slotLabel: '07:30–08:15 · Đã lưu',
    topic: 'Giới hạn dãy số',
    present: 38,
    absent: 1,
    late: 0,
    excused: 1,
    total: 40,
  },
  {
    id: 'att-03',
    orderLabel: '03',
    month: '10',
    dateLabel: '07/10 · Thứ Tư',
    slotLabel: '07:30–08:15 · Đã lưu',
    topic: 'Hàm số liên tục',
    present: 37,
    absent: 1,
    late: 2,
    excused: 0,
    total: 40,
  },
  {
    id: 'att-04',
    orderLabel: '04',
    month: '10',
    dateLabel: '05/10 · Thứ Hai',
    slotLabel: '07:30–08:15 · Đã lưu',
    topic: 'Ôn tập chương 1',
    present: 39,
    absent: 0,
    late: 1,
    excused: 0,
    total: 40,
  },
  {
    id: 'att-05',
    orderLabel: '01',
    month: '9',
    dateLabel: '28/09 · Thứ Hai',
    slotLabel: '07:30–08:15 · Đã lưu',
    topic: 'Mở đầu Giải tích',
    present: 39,
    absent: 1,
    late: 0,
    excused: 0,
    total: 40,
  },
  {
    id: 'att-06',
    orderLabel: '02',
    month: '9',
    dateLabel: '23/09 · Thứ Tư',
    slotLabel: '07:30–08:15 · Đã lưu',
    topic: 'Tập hợp và ánh xạ',
    present: 38,
    absent: 1,
    late: 1,
    excused: 0,
    total: 40,
  },
  {
    id: 'att-07',
    orderLabel: '01',
    month: '8',
    dateLabel: '26/08 · Thứ Tư',
    slotLabel: '07:30–08:15 · Đã lưu',
    topic: 'Giới thiệu học phần',
    present: 40,
    absent: 0,
    late: 0,
    excused: 0,
    total: 40,
  },
];

export const INITIAL_LIBRARY_FOLDERS: LibraryFolderItem[] = [
  { id: 'fld-1', name: 'Giải tích 1' },
  { id: 'fld-2', name: 'Dùng chung' },
];

export const INITIAL_LIBRARY_DOCUMENTS: LibraryDocumentItem[] = [
  {
    id: 'doc-1',
    name: 'Dinh_nghia_dao_ham.mp4',
    type: 'video',
    sizeLabel: '142 MB',
    sizeMb: 142,
    updatedAt: 'Hôm nay',
    subtitle: '142 MB · Bản nháp Nhóm 02',
    folder: 'Giải tích 1',
    formatLabel: 'MP4',
    pagesOrDuration: '20 phút',
    usedInClasses: ['Giải tích 1 – Nhóm 02'],
    description: 'Video bài giảng định nghĩa đạo hàm tại một điểm, ý nghĩa hình học và vật lý.',
  },
  {
    id: 'doc-2',
    name: 'Tóm tắt lý thuyết đạo hàm.pdf',
    type: 'pdf',
    sizeLabel: '3,2 MB',
    sizeMb: 3.2,
    updatedAt: 'Hôm qua',
    subtitle: '3,2 MB · 12 trang',
    folder: 'Giải tích 1',
    formatLabel: 'PDF',
    pagesOrDuration: '12 trang',
    usedInClasses: ['Giải tích 1 – Nhóm 02', 'Giải tích 1 – Nhóm 03'],
    description: 'Tài liệu tổng hợp công thức và ví dụ minh họa chương Đạo hàm và vi phân.',
  },
  {
    id: 'doc-3',
    name: 'Bai_tap_dao_ham_co_ban.docx',
    type: 'doc',
    sizeLabel: '0,4 MB',
    sizeMb: 0.4,
    updatedAt: '10/10/2026',
    subtitle: '0,4 MB · 10 câu luyện tập',
    folder: 'Giải tích 1',
    formatLabel: 'DOCX',
    pagesOrDuration: '10 câu luyện tập',
    usedInClasses: ['Giải tích 1 – Nhóm 02'],
    description: 'Phiếu bài tập tự luyện về đạo hàm cơ bản có đáp án gợi ý cho sinh viên.',
  },
];

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}
