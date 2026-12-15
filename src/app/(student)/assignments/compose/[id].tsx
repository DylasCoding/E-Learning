import { useAssignmentFlowStore } from '@/features/assignments/store/useAssignmentFlowStore';
import * as Picker from 'expo-image-picker';
import * as Documents from 'expo-document-picker';
import * as Crypto from 'expo-crypto';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/services/api/client';
import { errorMessage, queryClient } from '@/services/api/query';
import { useResource } from '@/services/api/resources';
import { uploadAttachment } from '@/services/storage/upload';
import { Result } from '@/components/layout/Resource';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiResponse } from '@/types';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertCircle,
  Camera,
  FileUp,
  Link2,
  Paperclip,
  Save,
  Trash2,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card, ConfirmModal, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

/**
 * F033 (Soạn bài làm · Đang tải lên · Lỗi tệp quá lớn) + F033-D (Bản nháp) + F035 (Modal xác nhận nộp)
 */
export default function ComposeEssayScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ComposeEssay key={id} assignmentId={id ?? (APP_CONFIG.useMockApi ? 'asg-1' : '')} />;
}
function ComposeEssay({ assignmentId }: { assignmentId: string }) {
  const demo = APP_CONFIG.useMockApi;
  const work = useResource<{ dueAt: string }>('/assignments/' + assignmentId, !demo && !!assignmentId);
  const [selected, select] = useState<{ name: string; form: FormData; requestId: string }[]>([]);
  const requestId = useRef('');
  const [accepted, setAccepted] = useState<string | null>(null);
  const userId = useAuthStore((s) => s.user?.id);
  const [attemptTime, setAttemptTime] = useState(Date.now);

  const drafts = useAssignmentFlowStore((s) => s.essayDrafts);
  const saveEssayDraft = useAssignmentFlowStore((s) => s.saveEssayDraft);
  const capturedPages = useAssignmentFlowStore((s) => s.capturedPages);
  const clearCapturedPages = useAssignmentFlowStore((s) => s.clearCapturedPages);
  const submitAssignment = useMockDbStore((s) => s.submitAssignment);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const existing = drafts[assignmentId];

  const [text, setText] = useState(
    existing?.text ??
      (demo ? 'Persona: Nguyễn Minh Anh (21 tuổi, sinh viên CNTT). Khó khăn chính là hay quên hạn nộp khi học nhiều lớp song song. Quyết định thiết kế 1: Đưa khối Bài tập sắp đến hạn lên ngay Trang chủ...' : '')
  );
  const [attachments, setAttachments] = useState<string[]>(
    existing?.attachments ?? (demo ? ['Persona_MinhAnh.pdf (1,8 MB)'] : [])
  );
  const [linkInput, setLinkInput] = useState(existing?.link ?? '');
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isLateDemo, setIsLateDemo] = useState(false);

  const allAttachments = demo ? [...attachments, ...capturedPages] : selected.map((file) => file.name);
  const late = demo ? isLateDemo : !!work.data && Date.parse(work.data.dueAt) < attemptTime;
  const submit = useMutation({
    mutationFn: async () => {
      if (!userId || useAuthStore.getState().user?.id !== userId) throw new Error();
      requestId.current ||= Crypto.randomUUID();
      let submissionId = accepted;
      if (!submissionId) {
        const result = await apiClient.post<ApiResponse<{ id: string }>>('/assignments/' + assignmentId + '/submissions', {
          requestId: requestId.current,
          content: text,
          link: linkInput.trim() || undefined,
        });
        submissionId = result.data.id;
        setAccepted(submissionId);
      }
      for (const file of selected)
        await uploadAttachment({ kind: 'submission', resourceId: submissionId, requestId: file.requestId }, file.form, useAuthStore.getState);
      return submissionId;
    },
    onSuccess: (id) => {
      if (useAuthStore.getState().user?.id !== userId) return;
      saveEssayDraft(assignmentId, { text: '', attachments: [], link: '' });
      void queryClient.invalidateQueries();
      router.replace({ pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_SUCCESS, params: {
        id: assignmentId, submissionId: id,
      }});
    },
  });
  const locked = submit.isPending || !!accepted;
  const chooseFile = async (camera: boolean) => {
    if (selected.length >= 10) {
      setFileError('Có thể nộp tối đa 10 tệp mỗi lần.');
      return;
    }
    setFileError(null);
    try {
      const form = new FormData();
      let name: string;
      if (camera) {
        if (!(await Picker.requestCameraPermissionsAsync()).granted) throw Error('permission');
        const photo = await Picker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.86 });
        if (photo.canceled) return;
        const file = photo.assets[0];
        name = file.fileName ?? 'Ảnh bài làm.jpg';
        form.append('file', { uri: file.uri, name, type: file.mimeType ?? 'image/jpeg' } as unknown as Blob);
      } else {
        const doc = await Documents.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
        if (doc.canceled) return;
        const file = doc.assets[0];
        if ((file.size ?? 0) > 32 * 1024 * 1024) throw Error('size');
        name = file.name;
        form.append('file', file.file ?? ({ uri: file.uri, name, type: file.mimeType ?? 'application/pdf' } as unknown as Blob));
      }
      if (useAuthStore.getState().user?.id !== userId) return;
      select((prev) => [...prev, { name, form, requestId: Crypto.randomUUID() }]);
    } catch (e) {
      setFileError(e instanceof Error && e.message === 'size' ? 'Tệp vượt quá 32 MB.' : 'Không thể mở tệp hoặc máy ảnh.');
    }
  };

  const handleAddLink = () => {
    if (!linkInput.trim()) {
      showPreset('required', 'Vui lòng nhập đường dẫn Figma / Drive');
      return;
    }
    if (!demo) {
      if (!/^https:\/\//i.test(linkInput.trim())) {
        setFileError('Vui lòng dùng liên kết HTTPS.');
        return;
      }
      showPreset('link');
      return;
    }
    setAttachments((prev) => [...prev, `Link: ${linkInput.trim()}`]);
    setLinkInput('');
    showPreset('link');
  };

  const handleSaveDraft = () => {
    saveEssayDraft(assignmentId, { text, attachments: demo ? allAttachments : [], link: linkInput });
    showToast(demo ? 'Đã lưu bản nháp lúc 09:40' : 'Đã lưu bản nháp trong phiên này', 'success');
  };

  const handleConfirmSubmit = () => {
    setConfirmOpen(false);
    if (!demo) return submit.mutate();
    submitAssignment(assignmentId, text);
    clearCapturedPages();
    router.replace({
      pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_SUCCESS,
      params: { late: isLateDemo ? '1' : '0' },
    });
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            className="h-9 w-9 items-start justify-center">
            <Image
              source={require('@/assets/figma/icon-back.svg')}
              style={{ width: 22, height: 22 }}
              contentFit="contain"
            />
          </Pressable>
          <Text className="text-[16px] font-bold text-ink-primary">Soạn bài làm</Text>
        </View>

        <Pressable
          onPress={handleSaveDraft}
          className="flex-row items-center gap-1 rounded-full bg-primary-soft px-3 py-1.5">
          <Save size={14} color={NetHocColors.primary} />
          <Text className="text-[12px] font-semibold text-primary">Lưu nháp</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1 px-5 pt-2"
          contentContainerStyle={{ paddingBottom: 28, gap: 16 }}
          keyboardShouldPersistTaps="handled">
          {existing ? (
            <Badge label={`Bản nháp · Đã lưu lúc ${existing.savedAt}`} tone="primary" />
          ) : null}

          <View className="gap-2">
            <Text className="text-[13px] font-semibold text-ink-primary">Nội dung bài làm</Text>
            <TextInput
              multiline
              textAlignVertical="top"
              accessibilityLabel="Nội dung bài làm"
              editable={!locked}
              value={text}
              onChangeText={setText}
              placeholder="Nhập câu trả lời hoặc giải thích quyết định thiết kế của bạn..."
              placeholderTextColor={NetHocColors.textMuted}
              className="min-h-[150px] rounded-[14px] border border-border bg-surface p-4 text-[14px] leading-[21px] text-ink-primary"
            />
          </View>

          {/* Attachment actions */}
          <View className="gap-2.5">
            <Text className="text-[13px] font-semibold text-ink-primary">Đính kèm tệp & ảnh</Text>
            <View className="flex-row gap-2.5">
              <View className="flex-1">
                <Button
                  label="Chụp ảnh bài"
                  variant="outline"
                  size="md"
                  leftIcon={<Camera size={17} color={NetHocColors.primary} />}
                  disabled={!demo && (Platform.OS === 'web' || locked)}
                  onPress={() => demo ? router.push(ROUTES.STUDENT_ASSIGNMENTS.ESSAY_CAMERA) : void chooseFile(true)}
                />
              </View>
              <View className="flex-1">
                <Button
                  label="Tải tệp PDF"
                  variant="secondary"
                  size="md"
                  leftIcon={<FileUp size={17} color={NetHocColors.primary} />}
                  disabled={!demo && locked}
                  onPress={() => {
                    if (!demo) return void chooseFile(false);
                    setFileError(null);
                    setUploading(true);
                    setTimeout(() => {
                      setUploading(false);
                      setAttachments((prev) => [...prev, `Bai_lam_${prev.length + 1}.pdf (2,1 MB)`]);
                      showToast('Đã tải tệp lên thành công', 'success');
                    }, 700);
                  }}
                />
              </View>
            </View>

            {/* Quick demo toggles for F033 states */}
            <View className="flex-row gap-2">
              <Pressable
                onPress={() =>
                  setFileError(
                    fileError
                      ? null
                      : 'Tệp Video_demo.mov (34 MB) vượt quá giới hạn 20 MB cho phép.'
                  )
                }
                className="rounded-full border border-border bg-surface px-3 py-1">
                <Text className="text-[11px] font-semibold text-ink-secondary">
                  {fileError ? 'Ẩn lỗi tệp lớn' : 'Test lỗi tệp quá lớn'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setIsLateDemo((l) => !l)}
                className="rounded-full border border-border bg-surface px-3 py-1">
                <Text className="text-[11px] font-semibold text-ink-secondary">
                  Modal: {isLateDemo ? 'Nộp muộn' : 'Đúng hạn'}
                </Text>
              </Pressable>
            </View>
          </View>

          {uploading ? (
            <Card className="gap-2 border-primary/30 bg-primary-soft/30">
              <Text className="text-[13px] font-semibold text-primary">
                Đang tải tệp lên… 64%
              </Text>
              <View className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                <View className="h-full w-2/3 rounded-full bg-primary" />
              </View>
            </Card>
          ) : null}

          {fileError ? (
            <View className="flex-row items-start gap-2.5 rounded-[12px] border border-danger/30 bg-danger-soft p-3.5">
              <AlertCircle size={18} color={NetHocColors.error} />
              <Text className="flex-1 text-[13px] text-danger">{fileError}</Text>
            </View>
          ) : null}

          {/* Add link row */}
          <View className="flex-row items-end gap-2">
            <View className="flex-1">
              <TextField
                label="Liên kết bài làm (Figma / Drive)"
                editable={!locked}
                value={linkInput}
                onChangeText={setLinkInput}
                placeholder="https://figma.com/file/..."
                leftIcon={<Link2 size={18} color={NetHocColors.primary} />}
              />
            </View>
            <Button label="Thêm" size="md" fullWidth={false} onPress={handleAddLink} />
          </View>

          {/* Attached list */}
          {allAttachments.length > 0 ? (
            <View className="gap-2">
              <Text className="text-[13px] font-semibold text-ink-secondary">
                Đã đính kèm ({allAttachments.length})
              </Text>
              {allAttachments.map((file, idx) => (
                <View
                  key={`${file}-${idx}`}
                  className="flex-row items-center gap-3 rounded-[14px] bg-surface p-3.5">
                  <Paperclip size={16} color={NetHocColors.primary} />
                  <Text className="flex-1 text-[13px] font-medium text-ink-primary" numberOfLines={1}>
                    {file}
                  </Text>
                  {!submit.isPending && (demo ? idx < attachments.length : idx < selected.length) ? (
                    <Pressable
                      onPress={() => demo ? setAttachments((prev) => prev.filter((_, i) => i !== idx)) : select((prev) => prev.filter((_, i) => i !== idx))}
                      hitSlop={8}>
                      <Trash2 size={16} color={NetHocColors.error} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>

        <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
          {submit.error && <Text accessibilityRole="alert" className="pb-2 text-danger">
            {accepted ? 'Đã lưu bài làm. Thử tải lại hoặc bỏ tệp bị lỗi.' : errorMessage(submit.error)}
          </Text>}
          {!demo && work.error && <Result query={work}>{() => null}</Result>}
          <Button
            label={accepted && submit.error ? 'Thử tải lại' : 'Nộp bài làm'}
            loading={submit.isPending}
            disabled={!demo && !work.data}

            onPress={() => {
              if (!text.trim() && (!demo || allAttachments.length === 0)) {
                showPreset('required', demo ? 'Vui lòng nhập nội dung hoặc đính kèm ít nhất 1 tệp' : 'Vui lòng nhập nội dung bài làm.');
                return;
              }
              if (accepted) return submit.mutate();
              setAttemptTime(Date.now());
              setConfirmOpen(true);
            }}
          />
        </View>
      </KeyboardAvoidingView>

      {/* F035 — Xác nhận nộp bài (Đúng hạn / Nộp muộn) */}
      <ConfirmModal
        visible={confirmOpen}
        title={late ? 'Xác nhận nộp bài muộn?' : 'Xác nhận nộp bài?'}
        description={
          !demo ? `Xác nhận gửi bài làm với ${selected.length} tệp đính kèm.` : isLateDemo
            ? 'Thời điểm nộp: 00:35 ngày 15/10 (muộn 36 phút so với hạn). Bài làm sẽ được đánh dấu nộp muộn.'
            : `Thời điểm nộp: 20:35 ngày 14/10 (đúng hạn) với ${allAttachments.length} tệp đính kèm.`
        }
        confirmLabel="Nộp bài ngay"
        cancelLabel="Kiểm tra lại"
        confirmVariant={late ? 'danger' : 'primary'}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}
