import { create } from 'zustand';

import type { QuizQuestion, QuizSubmissionState } from '../data/quizData';

interface AssignmentDraftStore {
  essayDrafts: Record<string, { text: string; attachments: string[]; link: string; savedAt: string }>;
  capturedPages: string[];
  lastQuizResult: QuizSubmissionState | null;
  /** Questions of the last live attempt (offline mode uses the built-in quiz). */
  lastQuizQuestions: QuizQuestion[] | null;
  saveEssayDraft: (
    assignmentId: string,
    draft: { text: string; attachments: string[]; link: string }
  ) => void;
  addCapturedPage: (label: string) => void;
  removeCapturedPage: (index: number) => void;
  clearCapturedPages: () => void;
  setLastQuizResult: (res: QuizSubmissionState, questions?: QuizQuestion[] | null) => void;
}

export const useAssignmentFlowStore = create<AssignmentDraftStore>((set) => ({
  essayDrafts: {},
  capturedPages: [],
  lastQuizResult: null,
  lastQuizQuestions: null,

  saveEssayDraft: (assignmentId, draft) =>
    set((state) => ({
      essayDrafts: {
        ...state.essayDrafts,
        [assignmentId]: { ...draft, savedAt: '09:40' },
      },
    })),

  addCapturedPage: (label) =>
    set((state) => ({ capturedPages: [...state.capturedPages, label] })),

  removeCapturedPage: (index) =>
    set((state) => ({
      capturedPages: state.capturedPages.filter((_, idx) => idx !== index),
    })),

  clearCapturedPages: () => set({ capturedPages: [] }),

  setLastQuizResult: (res, questions = null) => set({ lastQuizResult: res, lastQuizQuestions: questions }),
}));
