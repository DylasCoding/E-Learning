import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Documents from 'expo-document-picker';
import * as Crypto from 'expo-crypto';
import { Camera, Paperclip, Trash2, Upload } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout';
import { Hint, Result } from '@/components/layout/Resource';
import { Badge, Button, TextField } from '@/components/ui';
import type { Meta } from '@/components/ui/Attachments';
import { ROUTES } from '@/constants/routes';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { apiClient } from '@/services/api/client';
import { errorMessage, keys, queryClient } from '@/services/api/query';
import { useResource } from '@/services/api/resources';
import { uploadAttachment } from '@/services/storage/upload';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store';
import type { ApiResponse } from '@/types';

type Draft = { id: string; version: string; content: string; link: string | null; files: Meta[] };
type Essay = { id: string; title: string; dueAt: string; serverTime: string; draft: Draft | null };
export const fileLimit = 20 * 1024 * 1024;
export function EssayComposer({ id }: { id: string }) {
  const query = useResource<Essay>('/assignments/' + id, !!id);
  return (
    <ScreenContainer bottomSafeArea>
      <Result query={query}>{(work) => <Form work={work} />}</Result>
    </ScreenContainer>
  );
}

function Form({ work }: { work: Essay }) {
  const owner = useAuthStore((s) => s.user?.id);
  const path = '/assignments/' + work.id;
  const [version, updateVersion] = useState(work.draft?.version);
  const [content, edit] = useState(work.draft?.content ?? '');
  const [link, setLink] = useState(work.draft?.link ?? '');
  const [review, confirm] = useState<Draft>();
  const [progress, percent] = useState<number>();
  const [issue, warn] = useState('');
  const [serverOffset] = useState(() => Date.parse(work.serverTime) - Date.now());
  const [late, setLate] = useState(false);
  const show = useToastStore((s) => s.show);
  const account = () => !!owner && owner === useAuthStore.getState().user?.id;
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: [...keys.account(owner!), path] });
  const save = async () => {
    if (!account()) throw Error();
    const { data } = await apiClient.post<ApiResponse<Draft>>(path + '/draft', {
      version,
      content,
      link: link.trim() || undefined,
    });
    if (!account()) throw Error();
    updateVersion(data.version);
    queryClient.setQueryData<Essay>([...keys.account(owner!), path], (prev) =>
      prev ? { ...prev, draft: data } : prev,
    );
    return data;
  };
  const files = work.draft?.files ?? [];
  const task = useMutation({
    mutationFn: async (
      action:
        'save' | 'review' | 'camera' | 'send' | Documents.DocumentPickerAsset | { remove: string },
    ) => {
      if (!account()) throw Error();
      warn('');
      if (typeof action === 'object' && 'remove' in action) {
        await apiClient.delete('/files/' + action.remove);
        if (account()) await refresh();
        return;
      }
      if (action === 'send') {
        if (!review) throw Error();
        const { data } = await apiClient.post<ApiResponse<{ id: string }>>(path + '/draft/submit', {
          draftId: review.id,
          version: review.version,
          files: review.files.map((f) => f.id),
        });
        if (!account()) return;
        void queryClient.invalidateQueries({ queryKey: keys.account(owner!) });
        router.replace({
          pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_SUCCESS,
          params: { id: work.id, submissionId: data.id },
        });
        return;
      }
      if (action === 'review' && !content.trim() && !link.trim() && !files.length) {
        warn('Vui lòng nhập nội dung hoặc đính kèm ít nhất 1 tệp.');
        return;
      }
      if (link.trim() && !/^https:\/\//i.test(link.trim())) {
        warn('Vui lòng dùng liên kết HTTPS.');
        return;
      }
      const draft = await save();
      if (action === 'save') {
        show('Đã lưu bản nháp', 'success');
        return;
      }
      if (action === 'review') {
        setLate(Date.now() + serverOffset > Date.parse(work.dueAt));
        confirm(draft);
        return;
      }
      if (draft.files.length >= 10) {
        warn('Có thể nộp tối đa 10 tệp mỗi lần.');
        return;
      }
      if (action === 'camera') {
        router.push({
          pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_CAMERA,
          params: { id: work.id, draftId: draft.id },
        });
        return;
      }
      const form = new FormData();
      form.append(
        'file',
        action.file ??
          ({ uri: action.uri, name: action.name, type: action.mimeType } as unknown as Blob),
      );
      percent(0);
      await uploadAttachment(
        { kind: 'essayDraft', resourceId: draft.id, requestId: Crypto.randomUUID() },
        form,
        useAuthStore.getState,
        undefined,
        percent,
      );
      if (account()) await refresh();
    },
    onSettled: () => percent(undefined),
  });
  const choose = async () => {
    try {
      const doc = await Documents.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (doc.canceled || !account()) return;
      const file = doc.assets[0];
      if ((file.size ?? 0) > fileLimit) {
        warn('Tệp ' + file.name + ' vượt quá giới hạn 20 MB cho phép.');
        return;
      }
      task.mutate(file);
    } catch {
      warn('Không thể mở tệp. Vui lòng thử lại.');
    }
  };
  const busy = task.isPending;
  const error = issue || (task.error ? errorMessage(task.error) : '');
  const cancel = () => {
    if (!busy) {
      confirm(undefined);
      task.reset();
    }
  };
  const visible = review?.files ?? files;
  return (
    <>
      <ClassHeader title="Soạn bài làm" back={review ? cancel : () => router.back()} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 20,
            gap: 20,
          }}
        >
          <Text className="text-[24px] font-bold leading-[32px] text-ink-primary">
            {work.title}
          </Text>
          {!review && version && <Badge label="Bản nháp" tone="primary" />}
          <View className="gap-2">
            <Text className="text-[14px] font-semibold text-ink-primary">Nội dung bài làm</Text>
            <TextInput
              multiline
              textAlignVertical="top"
              accessibilityLabel="Nội dung bài làm"
              maxLength={10000}
              editable={!busy && !review}
              value={content}
              onChangeText={edit}
              placeholder="Nhập câu trả lời hoặc giải thích quyết định thiết kế của bạn..."
              className="min-h-[130px] rounded-xl border border-border bg-surface p-[14px] text-[14px] leading-5 text-ink-primary"
            />
          </View>
          <Text className="text-[16px] font-semibold text-ink-primary">
            {review ? 'Tệp đính kèm' : 'Đính kèm bài làm'}
          </Text>
          {!review && (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={choose}
                className="min-h-[108px] items-center justify-center gap-2 rounded-xl bg-primary-soft"
              >
                <Upload size={20} color="#64748b" />
                <Text className="text-[14px] font-semibold text-primary">Thêm tệp bài làm</Text>
                <Hint>PDF, JPG, PNG · Tối đa 20 MB/tệp</Hint>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => task.mutate('camera')}
                className="min-h-11 flex-row items-center gap-2"
              >
                <Camera size={22} color="#2563eb" />
                <Text className="text-[14px] text-primary">Chụp ảnh bài làm</Text>
              </Pressable>
            </>
          )}
          {progress !== undefined && (
            <View className="gap-2">
              <Hint>Đang tải tệp lên… {progress}%</Hint>
              <View className="h-1.5 rounded-full bg-primary-soft">
                <View
                  className="h-1.5 rounded-full bg-primary"
                  style={{ width: (String(progress) + '%') as `${number}%` }}
                />
              </View>
            </View>
          )}
          {visible.map((file) => (
            <View key={file.id} className="flex-row items-center gap-3 rounded-xl bg-[#f1f5f9] p-3">
              <Paperclip size={18} color="#64748b" />
              <View className="flex-1 gap-1">
                <Text className="font-semibold text-ink-primary">{file.filename || file.mime}</Text>
                <Hint>{Math.ceil(file.size / 1024)} KB</Hint>
              </View>
              {review ? (
                <Text>✓</Text>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Xóa tệp"
                  disabled={busy}
                  hitSlop={10}
                  onPress={() => task.mutate({ remove: file.id })}
                >
                  <Trash2 size={18} color="#dc2626" />
                </Pressable>
              )}
            </View>
          ))}
          {!visible.length && (
            <Hint>{review ? 'Chưa có tệp đính kèm' : 'Chưa có tệp đính kèm · Chưa nộp bài'}</Hint>
          )}
          {!review ? (
            <TextField
              label="Liên kết bài làm (Figma / Drive)"
              value={link}
              onChangeText={setLink}
              editable={!busy}
              placeholder="https://figma.com/file/..."
            />
          ) : (
            !!link && <Text className="text-primary">{link}</Text>
          )}
          {review && (
            <View
              className={
                late
                  ? 'gap-3 rounded-[20px] bg-[#fff4df] p-4'
                  : 'gap-3 rounded-[20px] bg-primary-soft p-4'
              }
            >
              <Text className="text-[16px] font-semibold text-ink-primary">
                {late ? 'Xác nhận nộp muộn?' : 'Xác nhận nộp bài?'}
              </Text>
              <Text className="text-[14px] leading-5 text-ink-primary">
                {late ? 'Đã quá hạn nộp. Bài làm sẽ được ghi nhận là nộp muộn. ' : ''}Kiểm tra lại
                các tệp trước khi xác nhận gửi.
              </Text>
            </View>
          )}
          {!!error && (
            <Text accessibilityRole="alert" className="text-danger">
              {error}
            </Text>
          )}
        </ScrollView>
        <View
          className="gap-2.5 px-5 pt-4"
          style={{ paddingBottom: Platform.OS === 'web' ? 44 : 16 }}
        >
          <Button size="lg"
            label={review ? (late ? 'Tiếp tục nộp bài' : 'Nộp bài ngay') : 'Kiểm tra trước khi nộp'}
            loading={busy}
            onPress={() => task.mutate(review ? 'send' : 'review')}
          />
          {!review && (
            <Button size="lg"
              variant="outline"
              label="Lưu bản nháp"
              disabled={busy}
              onPress={() => task.mutate('save')}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </>
  );
}
