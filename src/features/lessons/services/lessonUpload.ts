/**
 * Lecturer lesson flow against the Nest API:
 *   1. createDraftLesson   POST /classes/:id/lessons (no publishAt = hidden from students)
 *   2. uploadLessonContent POST /files (intent) -> POST /files/:id/lesson-content (multipart)
 *   3. attachCaptions      PATCH /files/:id/captions (optional, MP4 only)
 *   4. publishLesson       POST /lessons/:id/publish (now or scheduled, to one or more classes)
 */
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { APP_CONFIG } from '@/constants/config';
import { api, getAccessToken, HttpClientError } from '@/services/api';
import type { StoredFile } from '@/services/files';

export type LessonKind = 'video' | 'pdf' | 'reading';

export interface PickedLessonFile {
  uri: string;
  name: string;
  mime: string;
  size?: number;
}

interface ApiLesson {
  id: string;
  updatedAt: string;
}

const requestId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

export function createDraftLesson(
  classId: string,
  input: { title: string; chapter: string; kind: LessonKind; content: string; order: number }
) {
  return api.post<ApiLesson>(`/classes/${classId}/lessons`, {
    title: input.title.trim(),
    chapter: input.chapter.trim(),
    kind: input.kind,
    content: input.content.trim() || input.title.trim(),
    order: Math.max(1, input.order),
  });
}

/** Uploads the lesson file with real progress (0–1). Large videos can take minutes. */
export async function uploadLessonContent(
  lessonId: string,
  file: PickedLessonFile,
  onProgress?: (ratio: number) => void
): Promise<StoredFile> {
  // The intent call goes through the API client, which refreshes an expired token first.
  const intent = await api.post<{ id: string }>('/files', {
    kind: 'lesson',
    resourceId: lessonId,
    requestId: requestId(),
  });

  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(file.uri)).blob();
    form.append('file', new Blob([blob], { type: file.mime }), file.name);
  } else {
    form.append('file', { uri: file.uri, name: file.name, type: file.mime } as unknown as Blob);
  }

  // XMLHttpRequest reports upload progress; fetch does not.
  return new Promise<StoredFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${APP_CONFIG.apiBaseUrl}/files/${intent.id}/lesson-content`);
    const token = getAccessToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    if (Platform.OS === 'web') xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      let body: { data?: StoredFile; message?: string } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // Non-JSON error page; handled below.
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.data) {
        onProgress?.(1);
        resolve(body.data);
        return;
      }
      const messages: Record<number, string> = {
        413: 'Tệp quá lớn (tối đa 500 MB, DOCX tối đa 32 MB).',
        415: 'Định dạng tệp không hợp lệ. Chỉ nhận MP4, PDF hoặc DOCX.',
        401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      };
      reject(
        new HttpClientError({
          status: xhr.status,
          message:
            messages[xhr.status] ??
            (body.message && /[^\u0000-\u007f]/.test(body.message)
              ? body.message
              : 'Tải lên thất bại, vui lòng thử lại.'),
        })
      );
    };
    xhr.onerror = () =>
      reject(
        new HttpClientError({
          status: 0,
          code: 'NETWORK_ERROR',
          message: 'Mất kết nối mạng. Kiểm tra kết nối rồi thử lại; tệp đã chọn vẫn được giữ.',
        })
      );
    xhr.send(form);
  });
}

/** Attaches an SRT/VTT subtitle file to an uploaded MP4. */
export async function attachCaptions(fileId: string, caption: { uri: string; name: string }) {
  const content =
    Platform.OS === 'web'
      ? await (await fetch(caption.uri)).text()
      : await new File(caption.uri).text();
  return api.patch<StoredFile>(`/files/${fileId}/captions`, { filename: caption.name, content });
}

/** Publishes a draft lesson now or at `publishAt` to every class in `classIds`. */
export async function publishLesson(
  lessonId: string,
  input: { classIds: string[]; publishAt?: Date; notifyStudents: boolean }
) {
  const lesson = await api.get<ApiLesson>(`/lessons/${lessonId}`);
  return api.post(`/lessons/${lessonId}/publish`, {
    classIds: input.classIds,
    notifyStudents: input.notifyStudents,
    expectedUpdatedAt: lesson.updatedAt,
    ...(input.publishAt ? { publishAt: input.publishAt.toISOString() } : {}),
  });
}
