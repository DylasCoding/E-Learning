/** Quiz authoring draft and question conversion between the editor and the API. */
import { create } from 'zustand';

import { INITIAL_QUESTION_BANK, type QuizQuestionItem } from '@/features/lecturer/phase7MockData';
import { api } from '@/services/api';

import { rowsOf } from './format';
import { invalidateLive, useLive } from './useLive';

/** Question as stored by the API (assignment questions and the question bank). */
export interface ApiQuestion {
  prompt: string;
  type: 'single' | 'multiple' | 'short';
  options: string[];
  key: string[];
  hint?: string;
  explanation?: string;
}

const clip = (s: string, max = 160) => (s.trim().length > max ? s.trim().slice(0, max) : s.trim());

/** Editor question → API question. Fill-in and short answers accept the marked option texts. */
export function toApiQuestion(q: QuizQuestionItem): ApiQuestion {
  const options = [...new Set(q.options.map((o) => clip(o.text)).filter(Boolean))];
  const correct = q.options.filter((o) => o.correct).map((o) => clip(o.text, 200));
  if (q.type === 'fill' || q.type === 'short') {
    return {
      prompt: clip(q.prompt),
      type: 'short',
      options: [],
      key: correct.length ? correct : [clip(options[0] ?? 'Đáp án', 200)],
      explanation: '',
    };
  }
  const key = correct.filter((k) => options.includes(k));
  return {
    prompt: clip(q.prompt),
    type: q.type === 'multi' ? 'multiple' : 'single',
    options,
    key: q.type === 'single' ? key.slice(0, 1) : key,
    explanation: '',
  };
}

/** API question → editor question. */
export function fromApiQuestion(q: ApiQuestion, id: string, order: number): QuizQuestionItem {
  const letters = 'ABCDEFGHIJ';
  const options =
    q.type === 'short'
      ? q.key.map((k, i) => ({ key: letters[i], text: k, correct: true }))
      : q.options.map((o, i) => ({ key: letters[i], text: o, correct: q.key.includes(o) }));
  return {
    id,
    order,
    title: q.prompt.length > 40 ? `${q.prompt.slice(0, 39)}…` : q.prompt,
    prompt: q.prompt,
    type: q.type === 'multiple' ? 'multi' : q.type === 'short' ? 'short' : 'single',
    points: 1,
    chapter: 'Ngân hàng',
    difficulty: 'Trung bình',
    options,
  };
}

export function blankQuestion(order: number): QuizQuestionItem {
  return {
    id: `q-${Date.now()}`,
    order,
    title: `Câu hỏi ${order}`,
    prompt: 'Nhập nội dung câu hỏi…',
    type: 'single',
    points: 1,
    chapter: 'Chương 1',
    difficulty: 'Trung bình',
    options: [
      { key: 'A', text: 'Đáp án A', correct: true },
      { key: 'B', text: 'Đáp án B', correct: false },
    ],
  };
}

interface QuizDraft {
  title: string;
  duration: number;
  attempts: number;
  questions: QuizQuestionItem[];
  setSetup: (title: string, duration: number, attempts: number) => void;
  setQuestions: (questions: QuizQuestionItem[]) => void;
  addQuestions: (questions: QuizQuestionItem[]) => void;
  reset: () => void;
}

/** Carries a quiz from setup → question editor → assignment screen. */
export const useQuizDraftStore = create<QuizDraft>((set) => ({
  title: '',
  duration: 30,
  attempts: 1,
  questions: [],
  setSetup: (title, duration, attempts) => set({ title, duration, attempts }),
  setQuestions: (questions) => set({ questions }),
  addQuestions: (questions) =>
    set((s) => ({
      questions: [...s.questions, ...questions].map((q, i) => ({ ...q, order: i + 1 })),
    })),
  reset: () => set({ title: '', duration: 30, attempts: 1, questions: [] }),
}));

/** The lecturer's private question bank (GET /question-bank). */
export function useQuestionBank() {
  return useLive<QuizQuestionItem[]>(
    'lecturer:question-bank',
    async () => {
      const rows = rowsOf(await api.get<{ id: string; data: ApiQuestion }[]>('/question-bank?take=100'));
      return rows.map((r, i) => fromApiQuestion(r.data, r.id, i + 1));
    },
    INITIAL_QUESTION_BANK,
    []
  );
}

export async function saveToBank(questions: QuizQuestionItem[]) {
  for (const q of questions) await api.post('/question-bank', toApiQuestion(q));
  invalidateLive('lecturer:question-bank');
}
