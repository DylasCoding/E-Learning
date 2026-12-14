export interface ClassGradeSummary {
  id: string;
  className: string;
  lecturerName: string;
  average: number;
  rank: 'Giỏi' | 'Khá' | 'Trung bình';
  lessonsWatched: number;
  lessonsTotal: number;
  submitted: number;
  totalAssignments: number;
  onTime: number;
  late: number;
  components: {
    id: string;
    title: string;
    weight: string;
    score: number;
    maxScore: number;
    date: string;
    note?: string;
  }[];
}

export const MOCK_CLASS_GRADES: ClassGradeSummary[] = [
  {
    id: 'cls-ux01',
    className: 'Thiết kế giao diện UX01',
    lecturerName: 'ThS. Trần Quốc Bảo',
    average: 7.9,
    rank: 'Khá',
    lessonsWatched: 18,
    lessonsTotal: 24,
    submitted: 8,
    totalAssignments: 10,
    onTime: 6,
    late: 2,
    components: [
      {
        id: 'g1',
        title: 'Chuyên cần & Tham gia lớp',
        weight: '10%',
        score: 9.0,
        maxScore: 10,
        date: '16/10/2026',
      },
      {
        id: 'g2',
        title: 'Bài tập 01: Phân tích trải nghiệm ứng dụng',
        weight: '20%',
        score: 8.5,
        maxScore: 10,
        date: '04/10/2026',
        note: 'Phân tích sâu, minh họa rõ ràng.',
      },
      {
        id: 'g3',
        title: 'Bài tập 02: Wireframe luồng đăng nhập',
        weight: '20%',
        score: 7.0,
        maxScore: 10,
        date: '10/10/2026',
        note: 'Cần bổ sung trạng thái lỗi nhập liệu.',
      },
      {
        id: 'g4',
        title: 'Kiểm tra giữa kỳ: Tư duy thiết kế',
        weight: '50%',
        score: 8.0,
        maxScore: 10,
        date: '15/10/2026',
      },
    ],
  },
  {
    id: 'cls-rn02',
    className: 'Lập trình Di động React Native',
    lecturerName: 'ThS. Trần Quốc Bảo',
    average: 8.8,
    rank: 'Giỏi',
    lessonsWatched: 14,
    lessonsTotal: 16,
    submitted: 6,
    totalAssignments: 7,
    onTime: 6,
    late: 0,
    components: [
      {
        id: 'g5',
        title: 'Bài tập Auto Layout & Constraints',
        weight: '40%',
        score: 9.0,
        maxScore: 10,
        date: '08/10/2026',
      },
      {
        id: 'g6',
        title: 'Thiết kế hệ thống Component & Variables',
        weight: '60%',
        score: 8.7,
        maxScore: 10,
        date: '14/10/2026',
      },
    ],
  },
  {
    id: 'cls-eng01',
    className: 'Tiếng Anh giao tiếp',
    lecturerName: 'GV Phạm Mai Anh',
    average: 7.9,
    rank: 'Khá',
    lessonsWatched: 10,
    lessonsTotal: 15,
    submitted: 4,
    totalAssignments: 7,
    onTime: 3,
    late: 1,
    components: [
      {
        id: 'g7',
        title: 'Bài thuyết trình nhóm: Tech Trends',
        weight: '50%',
        score: 8.2,
        maxScore: 10,
        date: '06/10/2026',
      },
      {
        id: 'g8',
        title: 'Bài kiểm tra nghe – nói tuần 5',
        weight: '50%',
        score: 7.6,
        maxScore: 10,
        date: '12/10/2026',
      },
    ],
  },
];

export type AttendanceDayStatus = 'present' | 'late' | 'absent' | 'excused' | 'none';

export const OCTOBER_2026_ATTENDANCE: Record<number, AttendanceDayStatus> = {
  1: 'present',
  2: 'present',
  5: 'present',
  6: 'late',
  7: 'present',
  8: 'present',
  9: 'excused',
  12: 'present',
  13: 'late',
  14: 'present',
  15: 'absent',
  16: 'present',
};

export interface AchievementBadge {
  id: string;
  title: string;
  subtitle: string;
  earned: boolean;
  accent: string;
  iconName: 'cap' | 'bolt' | 'thumb' | 'star' | 'check' | 'flame';
}

export const STUDENT_BADGES: AchievementBadge[] = [
  {
    id: 'b1',
    title: 'Chăm chỉ đến lớp',
    subtitle: 'Có mặt đủ 5 buổi',
    earned: true,
    accent: '#312e81',
    iconName: 'cap',
  },
  {
    id: 'b2',
    title: 'Luôn sẵn sàng',
    subtitle: 'Nộp đúng hạn 5 bài',
    earned: true,
    accent: '#312e81',
    iconName: 'bolt',
  },
  {
    id: 'b3',
    title: 'Điểm số tỏa sáng',
    subtitle: 'Đạt từ 8 điểm kiểm tra',
    earned: true,
    accent: '#2563eb',
    iconName: 'thumb',
  },
  {
    id: 'b4',
    title: 'Chuyên cần vàng',
    subtitle: 'Có mặt 20 buổi · 8/20',
    earned: false,
    accent: '#cbd5e1',
    iconName: 'star',
  },
  {
    id: 'b5',
    title: 'Chuỗi 7 ngày học',
    subtitle: 'Đạt mục tiêu 7 ngày liên tiếp',
    earned: false,
    accent: '#cbd5e1',
    iconName: 'flame',
  },
  {
    id: 'b6',
    title: 'Hoàn thành khóa học',
    subtitle: 'Xem trọn 100% bài giảng 1 lớp',
    earned: false,
    accent: '#cbd5e1',
    iconName: 'check',
  },
];
