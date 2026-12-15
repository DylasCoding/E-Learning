export interface LecturerAssignmentCard {
  id: string;
  title: string;
  classCode: string;
  className: string;
  courseLabel: string;
  type: 'essay' | 'quiz';
  status: 'open' | 'closed' | 'draft';
  submittedCount: number;
  totalCount: number;
  unsubmittedCount: number;
  lateCount: number;
  pendingGradeCount: number;
  gradedCount: number;
  dueLabel: string;
  maxScore: number;
  published?: boolean;
}

export interface SubmissionStudentItem {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  classCode: string;
  courseLabel: string;
  studentName: string;
  studentCode: string;
  initials: string;
  submittedAt: string;
  fileType: 'PDF' | 'Ảnh' | 'Văn bản';
  fileName: string;
  fileSize: string;
  status: 'submitted' | 'missing' | 'late' | 'graded' | 'returned';
  score?: number;
  feedback?: string;
}

export interface QuizQuestionItem {
  id: string;
  order: number;
  title: string;
  prompt: string;
  type: 'single' | 'multi' | 'fill' | 'short';
  points: number;
  chapter: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Vận dụng';
  options: { key: string; text: string; correct: boolean }[];
}

export interface QuestionAnalysisItem {
  id: string;
  code: string;
  title: string;
  correctRate: number;
  distribution: { option: string; pct: number; isCorrect?: boolean }[];
  suggestion?: string;
}

export interface GradebookRow {
  id: string;
  studentName: string;
  studentCode: string;
  bt1: number | null;
  bt2: number | null;
  bt2Late?: boolean;
  kt: number | null;
}

export interface AtRiskStudentItem {
  id: string;
  studentName: string;
  studentCode: string;
  initials: string;
  classLabel: string;
  category: 'score_drop' | 'absence' | 'missing';
  headline: string;
  detail: string;
  priority: 'Ưu tiên cao' | 'Cần theo dõi';
}

export const INITIAL_LECTURER_ASSIGNMENTS: LecturerAssignmentCard[] = [
  {
    id: 'lasg-1',
    title: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    className: 'Thiết kế UI/UX căn bản · UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    type: 'essay',
    status: 'open',
    submittedCount: 32,
    totalCount: 40,
    unsubmittedCount: 8,
    lateCount: 3,
    pendingGradeCount: 12,
    gradedCount: 20,
    dueLabel: 'Hạn 14/10 · 23:59',
    maxScore: 10,
  },
  {
    id: 'lasg-2',
    title: 'Auto layout cơ bản',
    classCode: 'FG01',
    className: 'Figma từ con số 0 · FG01',
    courseLabel: 'Figma từ con số 0 · FG01',
    type: 'essay',
    status: 'open',
    submittedCount: 28,
    totalCount: 40,
    unsubmittedCount: 12,
    lateCount: 2,
    pendingGradeCount: 8,
    gradedCount: 20,
    dueLabel: 'Hạn 18/10 · 23:59',
    maxScore: 10,
  },
  {
    id: 'lasg-3',
    title: 'Kiểm tra · Tư duy thiết kế',
    classCode: 'UX01',
    className: 'Thiết kế UI/UX căn bản · UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    type: 'quiz',
    status: 'closed',
    submittedCount: 40,
    totalCount: 40,
    unsubmittedCount: 0,
    lateCount: 0,
    pendingGradeCount: 0,
    gradedCount: 40,
    dueLabel: 'Đóng 15/10 · 22:00',
    maxScore: 10,
    published: false,
  },
];

export const INITIAL_TRACKING_SUBMISSIONS: SubmissionStudentItem[] = [
  {
    id: 'sub-ma',
    assignmentId: 'lasg-1',
    assignmentTitle: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    studentName: 'Nguyễn Minh Anh',
    studentCode: 'SV26001',
    initials: 'MA',
    submittedAt: '14/10, 21:15 · PDF',
    fileType: 'PDF',
    fileName: 'MinhAnh_Persona.pdf',
    fileSize: '1,2 MB',
    status: 'submitted',
    score: 8.0,
  },
  {
    id: 'sub-da',
    assignmentId: 'lasg-1',
    assignmentTitle: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    studentName: 'Lê Đức Anh',
    studentCode: 'SV26002',
    initials: 'ĐA',
    submittedAt: '15/10, 08:30 · Muộn',
    fileType: 'PDF',
    fileName: 'DucAnh_Persona_v2.pdf',
    fileSize: '1,8 MB',
    status: 'late',
    score: 7.0,
  },
  {
    id: 'sub-mp',
    assignmentId: 'lasg-1',
    assignmentTitle: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    studentName: 'Trần Mai Phương',
    studentCode: 'SV26011',
    initials: 'MP',
    submittedAt: '14/10, 19:40 · PDF',
    fileType: 'PDF',
    fileName: 'MaiPhuong_Persona.pdf',
    fileSize: '980 KB',
    status: 'graded',
    score: 8.5,
  },
  {
    id: 'sub-bn',
    assignmentId: 'lasg-1',
    assignmentTitle: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    studentName: 'Ngô Bảo Ngọc',
    studentCode: 'SV26014',
    initials: 'BN',
    submittedAt: '14/10, 20:05 · Ảnh',
    fileType: 'Ảnh',
    fileName: 'BaoNgoc_UserPersona.png',
    fileSize: '2,4 MB',
    status: 'graded',
    score: 7.5,
  },
  {
    id: 'sub-gh',
    assignmentId: 'lasg-1',
    assignmentTitle: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    studentName: 'Trần Gia Huy',
    studentCode: 'SV26003',
    initials: 'GH',
    submittedAt: 'Chưa có bài làm',
    fileType: 'PDF',
    fileName: '',
    fileSize: '',
    status: 'missing',
  },
  {
    id: 'sub-th',
    assignmentId: 'lasg-1',
    assignmentTitle: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    studentName: 'Phạm Thu Hà',
    studentCode: 'SV26004',
    initials: 'TH',
    submittedAt: 'Chưa có bài làm',
    fileType: 'PDF',
    fileName: '',
    fileSize: '',
    status: 'missing',
  },
  {
    id: 'sub-kl',
    assignmentId: 'lasg-1',
    assignmentTitle: 'Phác thảo chân dung người dùng',
    classCode: 'UX01',
    courseLabel: 'Thiết kế UI/UX căn bản · UX01',
    studentName: 'Đỗ Khánh Linh',
    studentCode: 'SV26005',
    initials: 'KL',
    submittedAt: 'Chưa có bài làm',
    fileType: 'PDF',
    fileName: '',
    fileSize: '',
    status: 'missing',
  },
  {
    id: 'sub-fg1',
    assignmentId: 'lasg-2',
    assignmentTitle: 'Auto layout cơ bản',
    classCode: 'FG01',
    courseLabel: 'Figma từ con số 0 · FG01',
    studentName: 'Vũ Quốc Khánh',
    studentCode: 'SV26019',
    initials: 'QK',
    submittedAt: '16/10, 09:10 · PDF',
    fileType: 'PDF',
    fileName: 'QuocKhanh_AutoLayout.pdf',
    fileSize: '1,5 MB',
    status: 'submitted',
  },
];

export const INITIAL_QUIZ_QUESTIONS: QuizQuestionItem[] = [
  {
    id: 'q-1',
    order: 1,
    title: 'Quy trình tư duy thiết kế',
    prompt: 'Thứ tự chuẩn của 5 bước trong quy trình Design Thinking là gì?',
    type: 'single',
    points: 0.5,
    chapter: 'Chương 1',
    difficulty: 'Cơ bản',
    options: [
      { key: 'A', text: 'Thấu cảm → Xác định → Lên ý tưởng → Nguyên mẫu → Kiểm thử', correct: true },
      { key: 'B', text: 'Lên ý tưởng → Thiết kế UI → Lập trình → Phát hành', correct: false },
      { key: 'C', text: 'Khảo sát → Vẽ wireframe → Đóng gói', correct: false },
      { key: 'D', text: 'Sao chép đối thủ → Kiểm thử A/B → Triển khai', correct: false },
    ],
  },
  {
    id: 'q-2',
    order: 2,
    title: 'Mục tiêu phỏng vấn',
    prompt: 'Mục tiêu chính của buổi phỏng vấn người dùng định tính là gì?',
    type: 'single',
    points: 0.5,
    chapter: 'Chương 2',
    difficulty: 'Cơ bản',
    options: [
      { key: 'A', text: 'Hiểu sâu bối cảnh, động lực và khó khăn thực tế của người dùng', correct: true },
      { key: 'B', text: 'Thuyết phục người dùng yêu thích giải pháp của nhóm', correct: false },
      { key: 'C', text: 'Thu thập thật nhiều câu trả lời Có/Không nhanh chóng', correct: false },
      { key: 'D', text: 'Kiểm tra tốc độ tải trang của sản phẩm', correct: false },
    ],
  },
  {
    id: 'q-3',
    order: 3,
    title: 'Xác định pain point',
    prompt: 'Dấu hiệu nào giúp nhận diện đúng pain point của sinh viên khi học trực tuyến?',
    type: 'single',
    points: 0.5,
    chapter: 'Chương 2',
    difficulty: 'Trung bình',
    options: [
      { key: 'A', text: 'Người dùng lặp đi lặp lại việc bỏ lỡ hạn nộp do thông báo phân tán', correct: true },
      { key: 'B', text: 'Nhóm thiết kế thích màu xanh dương hơn màu tím', correct: false },
      { key: 'C', text: 'Ứng dụng có nhiều hình minh họa đẹp', correct: false },
      { key: 'D', text: 'Sinh viên dùng điện thoại màn hình lớn', correct: false },
    ],
  },
  {
    id: 'q-4',
    order: 4,
    title: 'Thấu cảm người dùng',
    prompt: 'Hoạt động nào giúp thấu cảm người dùng hiệu quả nhất trong giai đoạn Empathize?',
    type: 'single',
    points: 0.5,
    chapter: 'Chương 2',
    difficulty: 'Cơ bản',
    options: [
      { key: 'A', text: 'Phỏng vấn và quan sát thực tế', correct: true },
      { key: 'B', text: 'Dựa vào ý kiến của nhóm thiết kế', correct: false },
      { key: 'C', text: 'Sao chép sản phẩm cạnh tranh', correct: false },
      { key: 'D', text: 'Chọn màu theo xu hướng', correct: false },
    ],
  },
];

export const INITIAL_QUESTION_BANK: QuizQuestionItem[] = [
  {
    id: 'qb-1',
    order: 1,
    title: 'Hoạt động nào giúp thấu cảm người dùng?',
    prompt: 'Hoạt động nào giúp thấu cảm người dùng?',
    type: 'single',
    points: 0.5,
    chapter: 'Chương 2',
    difficulty: 'Cơ bản',
    options: [
      { key: 'A', text: 'Phỏng vấn và quan sát thực tế', correct: true },
      { key: 'B', text: 'Tự suy đoán hành vi', correct: false },
    ],
  },
  {
    id: 'qb-2',
    order: 2,
    title: 'Chọn các nguồn dữ liệu nghiên cứu định tính.',
    prompt: 'Chọn các nguồn dữ liệu nghiên cứu định tính.',
    type: 'multi',
    points: 0.5,
    chapter: 'Chương 2',
    difficulty: 'Trung bình',
    options: [
      { key: 'A', text: 'Ghi chép phỏng vấn sâu 1-1', correct: true },
      { key: 'B', text: 'Nhật ký trải nghiệm người dùng', correct: true },
    ],
  },
  {
    id: 'qb-3',
    order: 3,
    title: 'Thành phần cốt lõi của một User Persona hợp lệ?',
    prompt: 'Thành phần cốt lõi của một User Persona hợp lệ?',
    type: 'single',
    points: 0.5,
    chapter: 'Chương 2',
    difficulty: 'Cơ bản',
    options: [
      { key: 'A', text: 'Bối cảnh, mục tiêu, khó khăn và bằng chứng nghiên cứu', correct: true },
      { key: 'B', text: 'Chỉ cần tên giả định và ảnh chân dung đẹp', correct: false },
    ],
  },
  {
    id: 'qb-4',
    order: 4,
    title: 'Phân biệt kiểm chứng giả thuyết với khảo sát mở.',
    prompt: 'Phân biệt kiểm chứng giả thuyết với khảo sát mở.',
    type: 'short',
    points: 0.5,
    chapter: 'Chương 2',
    difficulty: 'Vận dụng',
    options: [],
  },
];

export const INITIAL_QUIZ_RESULTS = [
  { id: 'qr-1', name: 'Nguyễn Minh Anh', code: 'SV26001', initials: 'MA', correct: 16, total: 20, score: 8.0 },
  { id: 'qr-2', name: 'Lê Đức Anh', code: 'SV26002', initials: 'ĐA', correct: 12, total: 20, score: 6.0 },
  { id: 'qr-3', name: 'Trần Gia Huy', code: 'SV26003', initials: 'GH', correct: 8, total: 20, score: 4.0 },
  { id: 'qr-4', name: 'Trần Mai Phương', code: 'SV26011', initials: 'MP', correct: 18, total: 20, score: 9.0 },
  { id: 'qr-5', name: 'Ngô Bảo Ngọc', code: 'SV26014', initials: 'BN', correct: 15, total: 20, score: 7.5 },
  { id: 'qr-6', name: 'Phạm Thu Hà', code: 'SV26004', initials: 'TH', correct: 20, total: 20, score: 10.0 },
];

export const INITIAL_QUESTION_ANALYSIS: QuestionAnalysisItem[] = [
  {
    id: 'qa-1',
    code: 'C1',
    title: 'Quy trình thiết kế',
    correctRate: 90,
    distribution: [
      { option: 'A', pct: 90, isCorrect: true },
      { option: 'B', pct: 5 },
      { option: 'C', pct: 3 },
      { option: 'D', pct: 2 },
    ],
  },
  {
    id: 'qa-2',
    code: 'C2',
    title: 'Mục tiêu phỏng vấn',
    correctRate: 85,
    distribution: [
      { option: 'A', pct: 85, isCorrect: true },
      { option: 'B', pct: 8 },
      { option: 'C', pct: 5 },
      { option: 'D', pct: 2 },
    ],
  },
  {
    id: 'qa-3',
    code: 'C3',
    title: 'Xác định pain point',
    correctRate: 80,
    distribution: [
      { option: 'A', pct: 80, isCorrect: true },
      { option: 'B', pct: 10 },
      { option: 'C', pct: 5 },
      { option: 'D', pct: 5 },
    ],
  },
  {
    id: 'qa-4',
    code: 'C4',
    title: 'Thấu cảm người dùng',
    correctRate: 45,
    distribution: [
      { option: 'A', pct: 45, isCorrect: true },
      { option: 'B', pct: 30 },
      { option: 'C', pct: 15 },
      { option: 'D', pct: 10 },
    ],
    suggestion: '30% sinh viên nhầm lẫn giữa quan sát thực tế và lấy ý kiến nội bộ nhóm thiết kế.',
  },
  {
    id: 'qa-5',
    code: 'C5',
    title: 'Xây dựng persona',
    correctRate: 90,
    distribution: [
      { option: 'A', pct: 90, isCorrect: true },
      { option: 'B', pct: 5 },
      { option: 'C', pct: 5 },
      { option: 'D', pct: 0 },
    ],
  },
  {
    id: 'qa-6',
    code: 'C6',
    title: 'Nghiên cứu định tính',
    correctRate: 75,
    distribution: [
      { option: 'A', pct: 75, isCorrect: true },
      { option: 'B', pct: 15 },
      { option: 'C', pct: 5 },
      { option: 'D', pct: 5 },
    ],
  },
  {
    id: 'qa-7',
    code: 'C7',
    title: 'Đặt giả thuyết',
    correctRate: 80,
    distribution: [
      { option: 'A', pct: 80, isCorrect: true },
      { option: 'B', pct: 10 },
      { option: 'C', pct: 5 },
      { option: 'D', pct: 5 },
    ],
  },
  {
    id: 'qa-8',
    code: 'C8',
    title: 'Kiểm chứng giả thuyết',
    correctRate: 58,
    distribution: [
      { option: 'A', pct: 58, isCorrect: true },
      { option: 'B', pct: 22 },
      { option: 'C', pct: 12 },
      { option: 'D', pct: 8 },
    ],
    suggestion: 'Nên ôn lại cách thiết lập tiêu chí đạt/không đạt khi kiểm thử nguyên mẫu.',
  },
  {
    id: 'qa-9',
    code: 'C9',
    title: 'Bản đồ hành trình',
    correctRate: 82,
    distribution: [
      { option: 'A', pct: 82, isCorrect: true },
      { option: 'B', pct: 8 },
      { option: 'C', pct: 5 },
      { option: 'D', pct: 5 },
    ],
  },
  {
    id: 'qa-10',
    code: 'C10',
    title: 'Nguyên mẫu nhanh',
    correctRate: 88,
    distribution: [
      { option: 'A', pct: 88, isCorrect: true },
      { option: 'B', pct: 6 },
      { option: 'C', pct: 4 },
      { option: 'D', pct: 2 },
    ],
  },
];

export const INITIAL_GRADEBOOK_ROWS: GradebookRow[] = [
  { id: 'gb-1', studentName: 'Nguyễn Minh Anh', studentCode: 'SV26001', bt1: 7.5, bt2: 8.0, kt: 8.0 },
  { id: 'gb-2', studentName: 'Lê Đức Anh', studentCode: 'SV26002', bt1: 6.0, bt2: 7.0, bt2Late: true, kt: 6.0 },
  { id: 'gb-3', studentName: 'Trần Gia Huy', studentCode: 'SV26003', bt1: 6.0, bt2: null, kt: 4.0 },
  { id: 'gb-4', studentName: 'Trần Mai Phương', studentCode: 'SV26011', bt1: 8.5, bt2: 8.5, kt: 9.0 },
  { id: 'gb-5', studentName: 'Ngô Bảo Ngọc', studentCode: 'SV26014', bt1: 7.0, bt2: 7.5, kt: 7.5 },
  { id: 'gb-6', studentName: 'Phạm Thu Hà', studentCode: 'SV26004', bt1: 8.0, bt2: null, kt: 9.5 },
];

export const INITIAL_AT_RISK_STUDENTS: AtRiskStudentItem[] = [
  {
    id: 'stu-2',
    studentName: 'Trần Gia Bảo',
    studentCode: 'SV002',
    initials: 'GB',
    classLabel: 'UX01 – Thiết kế giao diện UX01',
    category: 'score_drop',
    headline: 'Điểm giảm 1,5 điểm',
    detail: 'Từ 7,0 xuống 5,5 · 05–14/10',
    priority: 'Ưu tiên cao',
  },
  {
    id: 'stu-4',
    studentName: 'Phạm Ngọc Hà',
    studentCode: 'SV004',
    initials: 'NH',
    classLabel: 'UX01 – Thiết kế giao diện UX01',
    category: 'absence',
    headline: 'Vắng 4 buổi',
    detail: '4/25 buổi · từ 01/09/2026',
    priority: 'Cần theo dõi',
  },
  {
    id: 'stu-1',
    studentName: 'Nguyễn Minh Anh',
    studentCode: '23ITB042',
    initials: 'MA',
    classLabel: 'UX01 – Thiết kế giao diện UX01',
    category: 'missing',
    headline: 'Chưa nộp 2 bài tập',
    detail: 'Bài tập 03 Onboarding & Kiểm tra giữa kỳ',
    priority: 'Cần theo dõi',
  },
];

export function formatScoreVi(value: number): string {
  return value.toFixed(1).replace('.', ',');
}

export function submissionOwner(id: string) {
  const row = INITIAL_TRACKING_SUBMISSIONS.find(item => item.id === id);
  if (!row) throw new Error('Unknown submission');
  return {
    studentId: row.id === 'sub-ma' ? 'stu-1' : 'stu-' + Number(row.studentCode.slice(-3)),
    assignmentId: row.assignmentId === 'lasg-2' ? 'asg-3' : row.assignmentId.replace(/^l/, ''),
  };
}
