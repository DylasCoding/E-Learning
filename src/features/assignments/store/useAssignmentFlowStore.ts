import { create } from 'zustand';

import type { QuizSubmissionState } from '../data/quizData';

interface AssignmentDraftStore {
  essayDrafts: Record<string, { text: string; attachments: string[]; link: string; savedAt: string }>;
  capturedPages: string[];
  lastQuizResult: QuizSubmissionState | null;
  saveEssayDraft: (
    assignmentId: string,
    draft: { text: string; attachments: string[]; link: string }
  ) => void;
  addCapturedPage: (label: string) => void;
  removeCapturedPage: (index: number) => void;
  clearCapturedPages: () => void;
  setLastQuizResult: (res: QuizSubmissionState) => void;
}

export const useAssignmentFlowStore = create<AssignmentDraftStore>((set) => ({
  essayDrafts: {},
  capturedPages: [],
  lastQuizResult: null,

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

  setLastQuizResult: (res) => set({ lastQuizResult: res }),
}));
