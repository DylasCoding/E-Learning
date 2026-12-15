export type QuizQuestionType = 'single' | 'multiple' | 'short_text';

export interface QuizQuestion {
  id: string;
  order: number;
  type: QuizQuestionType;
  points: number;
  topic: string;
  prompt: string;
  hintFlow?: string[];
  options?: { id: string; label: string }[];
  correctOptionIds?: string[];
  correctTextKeywords?: string[];
  sampleAnswer?: string;
  explanation: string;
}

export const UX_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    order: 1,
    type: 'single',
    points: 2,
    topic: 'Tư duy thiết kế',
    prompt: 'Bước đầu tiên trong quy trình tư duy thiết kế là gì?',
    hintFlow: ['Con người', 'Vấn đề', 'Giải pháp'],
    options: [
      { id: 'a', label: 'A. Thấu cảm với người dùng' },
      { id: 'b', label: 'B. Xây dựng nguyên mẫu' },
      { id: 'c', label: 'C. Kiểm thử giải pháp' },
      { id: 'd', label: 'D. Đóng gói giao diện cuối cùng' },
    ],
    correctOptionIds: ['a'],
    explanation:
      'Thấu cảm (Empathize) là bước đầu tiên giúp nhà thiết kế hiểu đúng bối cảnh, động lực và khó khăn thực sự của người dùng trước khi định nghĩa vấn đề.',
  },
  {
    id: 'q2',
    order: 2,
    type: 'multiple',
    points: 2,
    topic: 'Nghiên cứu người dùng',
    prompt: 'Những thành phần nào nên có trong một Chân dung người dùng (User Persona)?',
    options: [
      { id: 'a', label: 'A. Mục tiêu học tập chính của người dùng' },
      { id: 'b', label: 'B. Khó khăn / điểm nghẽn (Pain points)' },
      { id: 'c', label: 'C. Thói quen sử dụng thiết bị & bối cảnh học' },
      { id: 'd', label: 'D. Mã nguồn CSS chi tiết của toàn hệ thống' },
    ],
    correctOptionIds: ['a', 'b', 'c'],
    explanation:
      'User Persona tập trung vào mục tiêu, nỗi đau và hành vi sử dụng thực tế; chi tiết mã nguồn không thuộc phạm vi Persona.',
  },
  {
    id: 'q3',
    order: 3,
    type: 'short_text',
    points: 2,
    topic: 'Kiểm thử khả dụng',
    prompt: 'Theo nghiên cứu của Nielsen Norman Group, khoảng bao nhiêu người dùng đại diện đủ để phát hiện phần lớn (85%) lỗi khả dụng nghiêm trọng?',
    correctTextKeywords: ['5', 'năm'],
    sampleAnswer: '5 người dùng',
    explanation:
      'Kiểm thử lặp với 5 người dùng cho mỗi vòng giúp phát hiện khoảng 85% vấn đề khả dụng lớn với chi phí tối ưu.',
  },
  {
    id: 'q4',
    order: 4,
    type: 'single',
    points: 2,
    topic: 'Design System',
    prompt: 'Lợi ích lớn nhất của việc dùng Design Tokens (màu semantic, spacing, radius) là gì?',
    options: [
      { id: 'a', label: 'A. Tăng kích thước file thiết kế trên Figma' },
      { id: 'b', label: 'B. Đảm bảo tính nhất quán và dễ đồng bộ giữa Design và Code' },
      { id: 'c', label: 'C. Loại bỏ hoàn toàn nhu cầu kiểm thử giao diện' },
      { id: 'd', label: 'D. Chỉ dùng được trên nền tảng Web' },
    ],
    correctOptionIds: ['b'],
    explanation:
      'Design Tokens đóng vai trò ngôn ngữ chung giúp đổi màu, hỗ trợ theme và duy trì đồng bộ nhất quán giữa Figma và ứng dụng.',
  },
  {
    id: 'q5',
    order: 5,
    type: 'multiple',
    points: 2,
    topic: 'Thiết kế Mobile-First',
    prompt: 'Các nguyên tắc nào giúp tăng khả năng chạm chính xác trên điện thoại di động?',
    options: [
      { id: 'a', label: 'A. Vùng chạm tối thiểu 44–48pt cho nút và ô nhập' },
      { id: 'b', label: 'B. Đặt hành động chính ở vùng ngón cái dễ với tới' },
      { id: 'c', label: 'C. Dùng chữ cỡ 8px để nhồi nhiều nội dung nhất' },
      { id: 'd', label: 'D. Khoảng cách rõ ràng giữa các phần tử tương tác' },
    ],
    correctOptionIds: ['a', 'b', 'd'],
    explanation:
      'Vùng chạm đủ lớn (44–48pt), phân bố hợp lý trong vùng ngón cái và khoảng cách rõ ràng giúp hạn chế bấm nhầm trên mobile.',
  },
];

export interface QuizSubmissionState {
  answers: Record<string, string[] | string>;
  flagged: string[];
  elapsedSeconds: number;
  score: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  submittedAt: string;
}

export function gradeQuiz(
  answers: Record<string, string[] | string>,
  flagged: string[],
  elapsedSeconds: number,
  questions = UX_QUIZ_QUESTIONS
): QuizSubmissionState {
  let score = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  for (const q of questions) {
    const ans = answers[q.id];
    if (
      ans === undefined ||
      (Array.isArray(ans) && ans.length === 0) ||
      (typeof ans === 'string' && !ans.trim())
    ) {
      skippedCount++;
      continue;
    }

    let isCorrect = false;
    if (q.type === 'short_text' && typeof ans === 'string') {
      const lower = ans.toLowerCase();
      isCorrect = (q.correctTextKeywords ?? []).some((kw) => lower.includes(kw));
    } else if (Array.isArray(ans) && q.correctOptionIds) {
      const sortedA = [...ans].sort().join(',');
      const sortedC = [...q.correctOptionIds].sort().join(',');
      isCorrect = sortedA === sortedC;
    }

    if (isCorrect) {
      score += q.points;
      correctCount++;
    } else {
      wrongCount++;
    }
  }

  return {
    answers,
    flagged,
    elapsedSeconds,
    score,
    correctCount,
    wrongCount,
    skippedCount,
    submittedAt: '08:28:36 · 15/10/2026',
  };
}

export function quizQuestions(id: string) {
  if (id === 'asg-2') return UX_QUIZ_QUESTIONS;
  return [{
    ...UX_QUIZ_QUESTIONS[0], id: id + '-1', points: 10, hintFlow: undefined,
    prompt: 'Nên thử nghiệm giao diện với ai?',
    options: [{ id: 'a', label: 'Người dùng mục tiêu' }, { id: 'b', label: 'Chỉ nhóm lập trình' }],
    explanation: 'Người dùng mục tiêu giúp kiểm chứng giả định thiết kế.',
  }];
}
