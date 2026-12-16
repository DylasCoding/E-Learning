import { APP_CONFIG } from '@/constants/config';
import { apiClient } from '@/services/api/client';
import type { ApiResponse } from '@/types';

export async function uploadAttachment(
  input: { kind: 'announcementDraft' | 'cover' | 'essayDraft' | 'avatar' | 'lesson' | 'message' | 'leave' | 'submission' | 'announcement' | 'meeting'; resourceId: string; requestId: string },
  form: FormData,
  session: () => { accessToken: string | null; user?: { id: string } | null },
  onRequest?: (request: XMLHttpRequest) => void,
  onProgress?: (percent: number) => void,
  lessonContent = false,
) {
  const owner = session().user?.id;
  if (!owner) throw new Error('Missing session');
  const { data } = await apiClient.post<ApiResponse<{ id: string }>>('/files', input);
  const current = session();
  if (current.user?.id !== owner || !current.accessToken) throw new Error('Session changed');
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    onRequest?.(xhr);
    xhr.open('POST', APP_CONFIG.apiBaseUrl + '/files/' + data.id + (lessonContent ? '/lesson-content' : '/bytes'));
    xhr.setRequestHeader('Authorization', 'Bearer ' + current.accessToken);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((100 * event.loaded) / event.total));
    };
    xhr.timeout = lessonContent ? 14 * 60 * 1000 : 120000;
    xhr.onerror = xhr.onabort = xhr.ontimeout = () => reject(new Error('Upload interrupted'));
    xhr.onload = () => {
      if (xhr.status === 201 && session().user?.id === owner) resolve();
      else reject(new Error('Upload failed'));
    };
    xhr.send(form);
  });
  return data.id;
}
