import { api } from '@/services/api';
import { uploadFile, type StoredFile } from '@/services/files';

import type { CapturedPage } from '../store/useAssignmentFlowStore';

interface Draft {
  id: string;
  version: string;
  files?: StoredFile[];
}

/**
 * Submits an essay with photos of paper pages through the draft flow of the API:
 * save the draft, upload each photo to it, then submit the draft with its file list.
 */
export async function submitEssayWithPhotos(
  assignmentId: string,
  input: { content: string; link?: string; pages: CapturedPage[] },
  onProgress?: (done: number, total: number) => void
) {
  const detail = await api.get<{ draft?: Draft | null }>(`/assignments/${assignmentId}`);
  const draft = await api.post<Draft>(`/assignments/${assignmentId}/draft`, {
    version: detail.draft?.version,
    content: input.content.trim(),
    ...(input.link ? { link: input.link } : {}),
  });

  const uploaded: StoredFile[] = [];
  onProgress?.(0, input.pages.length);
  for (const [i, page] of input.pages.entries()) {
    uploaded.push(
      await uploadFile('essayDraft', draft.id, { uri: page.uri, name: page.name, type: 'image/jpeg' })
    );
    onProgress?.(i + 1, input.pages.length);
  }

  // The API checks that the list names every file on the draft, including earlier uploads.
  const files = [...(draft.files ?? []).map((f) => f.id), ...uploaded.map((f) => f.id)];
  return api.post<{ id: string; late: boolean }>(`/assignments/${assignmentId}/draft/submit`, {
    draftId: draft.id,
    version: draft.version,
    files,
  });
}
