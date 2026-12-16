import { useState, useRef, useEffect } from 'react';
import { Check, Paperclip } from 'lucide-react-native';
import { Platform, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as DocumentPicker from 'expo-document-picker';
import * as Picker from 'expo-image-picker';
import * as Crypto from 'expo-crypto';
import * as Sharing from 'expo-sharing';
import { File, Paths, Directory } from 'expo-file-system';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useMutation } from '@tanstack/react-query';
import { Button } from './Button';
import { apiClient } from '@/services/api';
import { useResource, useWrite } from '@/services/api/resources';
import { beginTransfer } from '@/services/storage/lessons';
import { uploadAttachment } from '@/services/storage/upload';
import { APP_CONFIG } from '@/constants/config';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiResponse } from '@/types';
import { queryClient, errorMessage } from '@/services/api/query';
import { Action, Hint, Result } from '@/components/layout/Resource';

export const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export type Meta = { durationSeconds?: number | null; captionName?: string | null; filename?: string | null; id: string; mime: string; size: number; ownerId: string };
type Props = {
  kind: 'lesson' | 'message' | 'leave' | 'submission' | 'announcement' | 'meeting';
  id: string;
  editable: boolean;
  title?: string;
  seconds?: number;
  files?: Meta[];
  mediaType?: string;
  compact?: boolean;
  selectedFile?: string;
};
const web = Platform.OS === 'web';
function mediaHeaders() {
  return { Authorization: 'Bearer ' + useAuthStore.getState().accessToken };
}
export async function ticket(id: string) {
  const result = await apiClient.post<ApiResponse<{ path: string }>>('/files/' + id + '/ticket', {});
  return APP_CONFIG.apiBaseUrl + result.data.path;
}
function Player({
  uri,
  lesson,
  seconds = 0,
  retry,
}: {
  uri: string;
  lesson?: string;
  seconds?: number;
  retry?: () => void;
}) {
  const [error, set] = useState(false);
  const player = useVideoPlayer(!web && uri.startsWith('http') ? { uri, headers: mediaHeaders() } : uri);
  const student = useAuthStore((s) => s.user?.role === 'student');
  useEffect(() => {
    const sub = player.addListener('statusChange', (event) => {
      if (event.status === 'error') set(true);
      if (event.status === 'readyToPlay' && seconds && player.currentTime < 1)
        player.currentTime = seconds;
    });
    const timer = setInterval(() => {
      if (student && lesson && player.playing)
        void apiClient
          .post('/lessons/' + lesson + '/progress', { seconds: Math.floor(player.currentTime) })
          .catch(() => set(true));
    }, 15000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [player, lesson, student, seconds]);
  return (
    <>
      <VideoView
        player={player}
        style={{ width: '100%', aspectRatio: 16 / 9 }}
        nativeControls
        fullscreenOptions={{ enable: true }}
      />
      {error && <Button label="Lỗi phát hoặc đồng bộ · Thử lại" onPress={retry} />}
    </>
  );
}
export function LocalFile({ uri, mime }: { uri: string; mime: string }) {
  const [attempt, restart] = useState(0);
  const share = useMutation({
    mutationFn: () => Sharing.shareAsync(uri, { mimeType: mime }),
  });
  if (mime === 'video/mp4')
    return <Player key={attempt} uri={uri} retry={() => restart((n) => n + 1)} />;
  if (mime.startsWith('image/'))
    return <Image source={{ uri }} contentFit="contain" style={{ height: 240, width: '100%' }} />;
  return (
    <>
      <Button label="Mở PDF" loading={share.isPending} onPress={() => share.mutate()} />
      {share.isError && <Hint>Không thể mở PDF trên thiết bị này. Vui lòng thử lại.</Hint>}
    </>
  );
}
export async function saveLessonFile(
  item: Pick<Meta, 'id' | 'mime' | 'size'>,
  lessonId: string,
  title?: string,
  signal?: AbortSignal,
  onProgress?: (percent: number) => void,
) {
  const uid = useAuthStore.getState().user?.id;
  if (web) {
    const url = await ticket(item.id);
    const response = await fetch(url, { headers: mediaHeaders(), signal });
    if (!response.ok) throw Error();
    const blob = await response.blob();
    if (blob.size !== item.size || !uid || useAuthStore.getState().user?.id !== uid) throw Error();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = (title || 'Tai-lieu') + '.' + item.mime.split('/')[1];
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return;
  }
  if (!uid || Paths.availableDiskSpace < item.size + 1048576) throw Error();
  const dir = new Directory(Paths.document, 'learning-' + uid);
  dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, item.id + '.' + item.mime.split('/')[1]);
  const tempName = item.id + '-' + Crypto.randomUUID() + '.part';
  const partial = new File(dir, tempName);
  const transfer = beginTransfer(uid, item, title || item.mime);
  const cancel = () => transfer.controller.abort();
  signal?.addEventListener('abort', cancel);
  try {
    const url = await ticket(item.id);
    if (uid !== useAuthStore.getState().user?.id || signal?.aborted || transfer.controller.signal.aborted) throw Error();
    await File.downloadFileAsync(url, partial, {
      idempotent: true,
      headers: mediaHeaders(),
      signal: transfer.controller.signal,
      onProgress: (e) => {
        transfer.update(e.bytesWritten);
        onProgress?.(Math.round((100 * e.bytesWritten) / item.size));
      },
    });
    if (partial.size !== item.size || uid !== useAuthStore.getState().user?.id || transfer.controller.signal.aborted) throw Error();
    partial.moveSync(file, { overwrite: true });
    new File(dir, item.id + '.json').writeSync(
      JSON.stringify({
        title,
        lessonId,
        mime: item.mime,
        uri: file.uri,
        expires: Date.now() + 7 * 86400000,
      }),
    );
    void queryClient.invalidateQueries({queryKey:['downloads',uid]});
  } finally {
    signal?.removeEventListener('abort',cancel);
    transfer.finish();
    const unfinished = new File(dir, tempName);
    if (unfinished.exists) unfinished.delete();
  }
}
export function ClassFiles({ kind, id }: { kind: 'announcement' | 'meeting'; id: string }) {
  const query = useResource<Meta[]>('/files/' + kind + '/' + id + '/list');
  if (query.data?.length === 0 && !query.error) return null;
  return <Result query={query}>{(files) => <>
    <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
      {kind === 'announcement' ? 'Tệp đính kèm · ' + files.length : 'Tài liệu chuẩn bị'}
    </Text>
    <View className="gap-3 rounded-[20px] bg-surface p-4">
      {files.map((item) => <Attachment key={item.id} item={item} parent={{ kind, id, editable: false }} />)}
    </View>
  </>}</Result>;
}

function Attachment({ item, parent }: { item: Meta; parent: Props }) {
  const uid = useAuthStore((s) => s.user?.id);
  const [progress, set] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const [uri, open] = useState('');
  useEffect(
    () => () => {
      if (web && uri) URL.revokeObjectURL(uri);
    },
    [uri],
  );
  const remove = useWrite('/files/' + item.id, undefined, 'delete');
  const show = useMutation({
    mutationFn: async () => {
      const path = await ticket(item.id);
      if (web) {
        const response = await fetch(path, { headers: mediaHeaders() });
        if (!response.ok || useAuthStore.getState().user?.id !== uid) throw Error();
        const url = URL.createObjectURL(await response.blob());
        if (item.mime === DOCX) {
          const link = document.createElement('a');
          link.href = url;
          link.download = item.filename || 'Tai_lieu.docx';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        } else open(url);
      } else if (item.mime === 'application/pdf' || item.mime === DOCX) {
        const f = await File.downloadFileAsync(path, new File(Paths.cache, item.id + (item.mime === DOCX ? '.docx' : '.pdf')), {
          idempotent: true,
          headers: mediaHeaders(),
        });
        try {
          if (uid !== useAuthStore.getState().user?.id) throw Error();
          await Sharing.shareAsync(f.uri, { mimeType: item.mime });
        } finally {
          if (f.exists) f.delete();
        }
      } else open(path);
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      abort.current = new AbortController();
      await saveLessonFile(item, parent.id, parent.title, abort.current.signal, set);
    },
  });
  return (
    <View className="gap-2">
      {parent.compact ? (
        <Pressable accessibilityRole="button" disabled={show.isPending} onPress={() => show.mutate()}
          className="bg-[#f1f5f9] h-[44px] rounded-[12px] px-3 flex-row items-center gap-2">
          <Paperclip size={16} color="#475569" />
          <Text className="flex-1 text-[12px] text-[#2563eb]" numberOfLines={1}>
            {show.isPending ? 'Đang tải…' : item.filename || item.mime}
          </Text>
        </Pressable>
      ) : !parent.editable && (parent.kind === 'announcement' || parent.kind === 'meeting' || parent.kind === 'leave') ? (
        <Pressable accessibilityRole="button" disabled={show.isPending} onPress={() => show.mutate()}
          className="flex-row items-center gap-3">
          {parent.kind==='leave' ? <Paperclip size={20} color="#aaa"/> : <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
            <Paperclip size={20} color="#64748b" />
          </View>}
          <View className="flex-1 gap-1">
            <Text className="text-[14px] font-semibold leading-5 text-ink-primary">{item.filename || item.mime}</Text>
            <Text className="text-[12px] leading-[17px] text-ink-secondary">
              {parent.kind==='leave' && !show.isPending ? (item.mime==='image/jpeg'?'JPG':item.mime.split('/')[1].toUpperCase())+' · '+Math.ceil(item.size/1024)+' KB' :
                Math.ceil(item.size / 1024)+' KB · '+(show.isPending ? 'Đang tải…' : 'Xem tệp ↓')}
            </Text>
          </View>
          {parent.kind==='leave'?<Check size={20} color="#aaa"/>:<Text className="text-primary">›</Text>}
        </Pressable>
      ) : <Button
        label={(item.mime === DOCX ? item.filename || 'DOCX' : item.mime) + ' · ' + Math.ceil(item.size / 1024) + ' KB'}
        variant="soft"
        loading={show.isPending}
        onPress={() => show.mutate()}
      />}
      {show.isError && <Hint>{errorMessage(show.error)}</Hint>}
      {uri &&
        (item.mime === 'video/mp4' ? (
          <Player
            key={uri}
            uri={uri}
            lesson={parent.id}
            seconds={parent.seconds}
            retry={() => show.mutate()}
          />
        ) : item.mime === 'application/pdf' ? (
          <iframe title="PDF" src={uri} style={{ width: '100%', height: 460 }} />
        ) : (
          <Image
            source={{ uri, headers: web ? undefined : mediaHeaders() }}
            style={{ width: '100%', height: 220 }}
            contentFit="contain"
            cachePolicy="none"
          />
        ))}
      {!web && parent.kind === 'lesson' && !parent.editable && (
        <>
          <Button
            variant="ghost"
            label={
              save.isPending
                ? 'Hủy · ' + progress + '%'
                : save.isSuccess
                  ? 'Đã tải xuống'
                  : 'Tải ngoại tuyến'
            }
            onPress={() => (save.isPending ? abort.current?.abort() : save.mutate())}
          />
          {save.isError && <Hint>Không thể tải. Kiểm tra kết nối và dung lượng.</Hint>}
        </>
      )}
      {uid === item.ownerId && parent.editable && <Action task={remove} label="Xóa tệp" soft />}
    </View>
  );
}
export function Attachments(props: Props) {
  const { kind, id, editable } = props;
  const query = useResource<Meta[]>('/files/' + kind + '/' + id + '/list', !props.files);
  const [progress, set] = useState(0);
  const [canRetry, retry] = useState(false);
  const active = useRef<XMLHttpRequest | null>(null);
  const pending = useRef<{ form: FormData; requestId: string } | null>(null);
  const upload = useMutation({
    mutationFn: async (camera: boolean | null) => {
      set(0);
      if (camera !== null) {
        pending.current = null;
        retry(false);
        const form = new FormData();
        if (camera) {
          if (!(await Picker.requestCameraPermissionsAsync()).granted) throw Error('permission');
          const photo = await Picker.launchCameraAsync({
            allowsEditing: true,
            quality: 0.85,
            mediaTypes: ['images'],
          });
          if (photo.canceled) return;
          const a = photo.assets[0];
          form.append('file', {
            uri: a.uri,
            name: 'photo.jpg',
            type: a.mimeType || 'image/jpeg',
          } as unknown as Blob);
        } else {
          const doc = await DocumentPicker.getDocumentAsync({
            type:
              kind === 'lesson'
                ? ['image/png', 'image/jpeg', 'application/pdf', 'video/mp4']
                : ['image/png', 'image/jpeg', 'application/pdf', ...(kind === 'announcement' ? [DOCX] : [])],
            copyToCacheDirectory: true,
          });
          if (doc.canceled) return;
          const a = doc.assets[0];
          if ((a.size ?? 0) > (kind === 'announcement' ? 10 : 32) * 1024 * 1024) throw Error('size');
          form.append(
            'file',
            a.file ?? ({ uri: a.uri, name: a.name, type: a.mimeType } as unknown as Blob),
          );
        }
        pending.current = { form, requestId: Crypto.randomUUID() };
        retry(true);
      }
      if (!pending.current) return;
      const { form, requestId } = pending.current;
      await uploadAttachment({ kind, resourceId: id, requestId }, form, useAuthStore.getState, (xhr) => {
        active.current = xhr;
      }, set);
      pending.current = null;
      retry(false);
      await queryClient.invalidateQueries({ queryKey: [] });
    },
  });
  return (
    <View className="gap-2">
      <Result query={props.files ? { ...query, data: props.files, error: null } : query} empty={props.mediaType ? 'Chưa có tài liệu phù hợp.' : ''}>
        {(files) => {
          const visible = files.filter((file) =>
            (!props.mediaType || file.mime === props.mediaType) &&
            (!props.selectedFile || file.id === props.selectedFile));
          return visible.length ? visible.map((f) => <Attachment key={f.id} item={f} parent={props} />)
            : props.mediaType || props.selectedFile ? <Hint>Chưa có tài liệu phù hợp.</Hint> : null;
        }}
      </Result>
      {editable && (
        <>
          {upload.isPending ? (
            <Button label={'Hủy tải lên · ' + progress + '%'} onPress={() => active.current?.abort()} />
          ) : (
            <>
              <Button label="Đính kèm tệp" variant="soft" onPress={() => upload.mutate(false)} />
              {!web && <Button label="Chụp ảnh" variant="ghost" onPress={() => upload.mutate(true)} />}
            </>
          )}
          {upload.isError && (
            <>
              <Text>Kiểm tra quyền, kết nối và định dạng tệp (tối đa {kind === 'announcement' ? 10 : 32} MB).</Text>
              {canRetry && <Button label="Thử lại" onPress={() => upload.mutate(null)} />}
            </>
          )}
        </>
      )}
    </View>
  );
}
