import { create } from 'zustand';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { apiClient, HttpClientError } from '@/services/api';
import type { ApiResponse } from '@/types';

type Reading = { title: string; content: string; updatedAt: string; id: string };
type Entry = {
  title: string;
  lessonId: string;
  mime: string;
  uri: string;
  expires: number;
  manifest: File;
  content?: string;
  version?: string;
  pending?: boolean;
  completed?: boolean;
};

type Transfer = {
  owner: string;
  id: string;
  title: string;
  size: number;
  bytes: number;
  controller: AbortController;
};
export const useTransfers = create<Transfer[]>(() => []);
export function beginTransfer(owner: string, file: { id: string; size: number }, title: string) {
  const { id, size } = file;
  if (useTransfers.getState().some((t) => t.id === id && t.owner === owner)) throw Error('busy');
  const controller = new AbortController();
  useTransfers.setState(
    (rows) => [...rows, { owner, id, size, title, bytes: 0, controller }],
    true,
  );
  return {
    controller,
    update: (bytes: number) =>
      useTransfers.setState(
        (rows) => rows.map((t) => (t.controller === controller ? { ...t, bytes } : t)),
        true,
      ),
    finish: () =>
      useTransfers.setState((rows) => rows.filter((t) => t.controller !== controller), true),
  };
}

function folder(id: string) {
  return new Directory(Paths.document, 'learning-' + id);
}
export function cleanLessons(id: string) {
  if (Platform.OS === 'web') return;
  for (const item of useTransfers.getState()) if (item.owner === id) item.controller.abort();
  useTransfers.setState((rows) => rows.filter((item) => item.owner !== id), true);
  const dir = folder(id);
  if (dir.exists) dir.delete();
}
export function saveReading(uid: string, lesson: Reading) {
  if (Platform.OS === 'web' || Paths.availableDiskSpace < 1048576) throw Error('storage');
  const dir = folder(uid);
  dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, 'reading-' + lesson.id + '.json');
  file.writeSync(
    JSON.stringify({
      lessonId: lesson.id,
      version: lesson.updatedAt,
      title: lesson.title,
      content: lesson.content,
      mime: 'text/plain',
      uri: file.uri,
      expires: Date.now() + 7 * 86400000,
    }),
  );
}
export function queueCompletion(entry: Entry) {
  const { manifest, ...data } = entry;
  if (!manifest.exists || entry.expires <= Date.now()) throw Error('expired');
  manifest.writeSync(JSON.stringify({ ...data, pending: true }));
}
export function forget(entry: Entry) {
  const f = new File(entry.uri);
  if (f.exists) f.delete();
  if (entry.manifest.exists) entry.manifest.delete();
}
export async function downloads(id: string, online: boolean, current: () => string | undefined) {
  const output: Entry[] = [];
  if (Platform.OS === 'web') return output;
  const dir = folder(id);
  if (!dir.exists) return output;
  for (const f of dir.list()) {
    if (!(f instanceof File) || !f.name.endsWith('.json')) continue;
    let item: Entry;
    try {
      item = { ...JSON.parse(await f.text()), manifest: f };
    } catch {
      continue;
    }
    if (!item.uri?.startsWith(dir.uri) || !new File(item.uri).exists) continue;
    if (item.expires <= Date.now()) {
      forget(item);
      continue;
    }
    if (online) {
      if (current() !== id) return [];
      try {
        if (item.mime === 'text/plain') {
          const url = '/lessons/' + item.lessonId;
          const { data } = await apiClient.get<ApiResponse<Reading>>(url);
          if (item.version !== data.updatedAt) {
            forget(item);
            continue;
          }
          if (item.pending && f.exists && current() === id) {
            await apiClient.post(url + '/progress', { completed: true });
            if (!f.exists) continue;
            const { manifest, ...rest } = item;
            item.pending = false;
            item.completed = true;
            manifest.writeSync(JSON.stringify({ ...rest, pending: false, completed: true }));
          }
        } else await apiClient.post('/files/' + f.name.slice(0, -5) + '/ticket', {});
      } catch (e) {
        if (e instanceof HttpClientError && [401, 403, 404].includes(e.status)) {
          forget(item);
          continue;
        }
      }
    }
    output.push(item);
  }
  return output;
}
