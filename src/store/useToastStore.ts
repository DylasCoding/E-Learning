import { create } from 'zustand';

export type ToastTone = 'success' | 'warning' | 'error' | 'info';

/**
 * 13 preset toast keys from Figma `Overlays & Toast (bổ sung)` (node 759:28379).
 */
export type FigmaToastPreset =
  | 'copy'
  | 'share'
  | 'remind'
  | 'excel'
  | 'pdf'
  | 'lock'
  | 'resend'
  | 'comment'
  | 'cache'
  | 'correct'
  | 'saveq'
  | 'link'
  | 'required';

export const TOAST_PRESETS: Record<FigmaToastPreset, { message: string; tone: ToastTone }> = {
  copy: { message: 'Đã sao chép mã lớp K7M2QX', tone: 'success' },
  share: { message: 'Đang mở ứng dụng để chia sẻ lời mời…', tone: 'success' },
  remind: { message: 'Đã gửi nhắc nhở tới 8 sinh viên chưa nộp', tone: 'success' },
  excel: { message: 'Đang tải Bang_diem_UX01.xlsx về thiết bị', tone: 'success' },
  pdf: { message: 'Đã lưu tài liệu về thiết bị', tone: 'success' },
  lock: { message: 'Bài 08 sẽ mở lúc 08:00 ngày 16/10', tone: 'info' },
  resend: { message: 'Đã gửi lại email xác thực', tone: 'success' },
  comment: { message: 'Đã gửi bình luận', tone: 'success' },
  cache: { message: 'Đã xóa 128 MB bộ nhớ đệm', tone: 'success' },
  correct: { message: 'Đã đánh dấu câu trả lời đúng', tone: 'success' },
  saveq: { message: 'Đã lưu câu hỏi 4', tone: 'success' },
  link: { message: 'Đã thêm liên kết bài làm', tone: 'success' },
  required: { message: 'Vui lòng hoàn thành các thông tin bắt buộc', tone: 'warning' },
};

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ToastState {
  toast: ToastItem | null;
  show: (message: string, tone?: ToastTone, durationMs?: number) => void;
  showPreset: (preset: FigmaToastPreset, overrideMessage?: string, durationMs?: number) => void;
  hide: () => void;
}

let hideTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,

  show: (message, tone = 'success', durationMs = 2800) => {
    if (hideTimer) clearTimeout(hideTimer);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set({ toast: { id, message, tone } });

    hideTimer = setTimeout(() => {
      set((state) => (state.toast?.id === id ? { toast: null } : state));
    }, durationMs);
  },

  showPreset: (preset, overrideMessage, durationMs = 2800) => {
    const config = TOAST_PRESETS[preset];
    useToastStore.getState().show(overrideMessage ?? config.message, config.tone, durationMs);
  },

  hide: () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = null;
    set({ toast: null });
  },
}));
