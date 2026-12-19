/**
 * Upload and download of private files through the Nest API (/v1/files).
 *
 * Upload:   POST /files {kind, resourceId, requestId} -> POST /files/:id/bytes (multipart "file")
 * Download: POST /files/:id/ticket -> GET <path> with the bearer token. The file is saved
 *           in the app cache on phones; on web it becomes a blob URL.
 */
import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { APP_CONFIG } from '@/constants/config';
import { api, getAccessToken, HttpClientError } from '@/services/api';

export type FileKind = 'lesson' | 'submission' | 'essayDraft' | 'announcement';

export interface StoredFile {
  id: string;
  filename: string | null;
  mime: string | null;
  size: number | null;
}

export interface LocalUpload {
  uri: string;
  name: string;
  type: 'image/jpeg' | 'image/png' | 'application/pdf';
}

const requestId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

/** Uploads one local file (camera photo, picked file) and returns the stored attachment. */
export async function uploadFile(kind: FileKind, resourceId: string, file: LocalUpload) {
  const intent = await api.post<{ id: string }>('/files', { kind, resourceId, requestId: requestId() });
  const form = new FormData();
  if (Platform.OS === 'web') {
    // On web the camera returns a data/blob URI; send the bytes as a Blob.
    const blob = await (await fetch(file.uri)).blob();
    form.append('file', new Blob([blob], { type: file.type }), file.name);
  } else {
    // React Native's FormData streams the file from its URI.
    form.append('file', { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
  }
  return api.upload<StoredFile>(`/files/${intent.id}/bytes`, form);
}

export function listFiles(kind: FileKind, resourceId: string) {
  return api.get<StoredFile[]>(`/files/${kind}/${resourceId}/list`);
}

const EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

/** File types the in-app viewer can show; others are saved straight to the device. */
export const VIEWABLE_MIMES = ['application/pdf', 'image/jpeg', 'image/png'];

/** File extension for a MIME type, used when naming saved files. */
export const extensionOf = (mime: string) => EXTENSIONS[mime] ?? 'bin';

export interface DownloadedFile {
  /** file:// URI on phones, blob: URL on web. */
  uri: string;
  mime: string;
}

/**
 * Downloads an attachment the signed-in user may read. Phones keep a copy in the cache,
 * so opening the same document again does not download it twice.
 */
export async function downloadFile(id: string, mime: string): Promise<DownloadedFile> {
  const ext = EXTENSIONS[mime] ?? 'bin';
  let cached: File | null = null;
  if (Platform.OS !== 'web') {
    const dir = new Directory(Paths.cache, 'documents');
    if (!dir.exists) dir.create({ intermediates: true });
    cached = new File(dir, `${id}.${ext}`);
    if (cached.exists && cached.size > 0) return { uri: cached.uri, mime };
  }

  const ticket = await api.post<{ path: string }>(`/files/${id}/ticket`, {});
  const url = `${APP_CONFIG.apiBaseUrl}${ticket.path}`;
  const token = getAccessToken();
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  try {
    if (cached) {
      const file = await File.downloadFileAsync(url, cached, { headers, idempotent: true });
      return { uri: file.uri, mime };
    }
    const res = await fetch(url, { headers, credentials: 'include' });
    if (!res.ok) throw new Error(String(res.status));
    return { uri: URL.createObjectURL(await res.blob()), mime };
  } catch (e) {
    console.warn('[files] download failed', e);
    throw new HttpClientError({
      status: 0,
      code: 'DOWNLOAD_FAILED',
      message: 'Không tải được tài liệu. Kiểm tra kết nối rồi thử lại.',
    });
  }
}

/** Reads a downloaded file as base64 (used to hand a PDF to the in-app viewer). */
export function readBase64(uri: string) {
  return new File(uri).base64();
}

/**
 * Saves a downloaded document where the user can find it later.
 * Android: the user picks a folder (e.g. Download) and the file is written there.
 * iOS: the share sheet opens, where "Lưu vào Tệp" stores it in the Files app.
 * Returns false when the user cancelled.
 */
export async function saveToDevice(file: DownloadedFile, filename: string): Promise<boolean> {
  const safeName = filename.replace(/[\\/:*?"<>|]/g, '_');
  if (Platform.OS === 'web') {
    const link = document.createElement('a');
    link.href = file.uri;
    link.download = safeName;
    link.click();
    return true;
  }
  if (Platform.OS === 'android') {
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch {
      return false; // picker closed
    }
    const target = folder.createFile(safeName, file.mime);
    await target.write(await new File(file.uri).bytes());
    return true;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('Thiết bị không hỗ trợ lưu tệp.');
  await Sharing.shareAsync(file.uri, {
    mimeType: file.mime,
    UTI: file.mime === 'application/pdf' ? 'com.adobe.pdf' : 'public.jpeg',
  });
  return true;
}
