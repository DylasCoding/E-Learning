import { create } from 'zustand';

import type { QuizQuestion, QuizSubmissionState } from '../data/quizData';

/** A photo of a paper page taken with the camera, kept on the device until it is submitted. */
export interface CapturedPage {
  uri: string;
  width: number;
  height: number;
  name: string;
}

interface AssignmentDraftStore {
  essayDrafts: Record<string, { text: string; attachments: string[]; link: string; savedAt: string }>;
  capturedPages: CapturedPage[];
  lastQuizResult: QuizSubmissionState | null;
  /** Questions of the last live attempt (offline mode uses the built-in quiz). */
  lastQuizQuestions: QuizQuestion[] | null;
  saveEssayDraft: (
    assignmentId: string,
    draft: { text: string; attachments: string[]; link: string }
  ) => void;
  addCapturedPage: (page: CapturedPage) => void;
  replaceCapturedPage: (index: number, page: CapturedPage) => void;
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

  addCapturedPage: (page) =>
    set((state) => ({ capturedPages: [...state.capturedPages, page] })),

  replaceCapturedPage: (index, page) =>
    set((state) => ({
      capturedPages: state.capturedPages.map((p, idx) => (idx === index ? page : p)),
    })),

  removeCapturedPage: (index) =>
    set((state) => ({
      capturedPages: state.capturedPages.filter((_, idx) => idx !== index),
    })),

  clearCapturedPages: () => set({ capturedPages: [] }),

  setLastQuizResult: (res, questions = null) => set({ lastQuizResult: res, lastQuizQuestions: questions }),
}));
