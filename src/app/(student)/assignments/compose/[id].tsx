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
import { useState } from 'react';
import {
  ActivityIndicator,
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
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useAssignmentFlowStore } from '@/features/assignments';
import { submitEssayWithPhotos } from '@/features/assignments/services/submitEssay';
import { useMockDbStore } from '@/mocks';
import { refreshAssignments } from '@/mocks/remote';
import { useToastStore } from '@/store';

/**
 * F033 (Soạn bài làm · Đang tải lên · Lỗi tệp quá lớn) + F033-D (Bản nháp) + F035 (Modal xác nhận nộp)
 */
export default function ComposeEssayScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const assignmentId = id ?? 'asg-1';

  const drafts = useAssignmentFlowStore((s) => s.essayDrafts);
  const saveEssayDraft = useAssignmentFlowStore((s) => s.saveEssayDraft);
  const capturedPages = useAssignmentFlowStore((s) => s.capturedPages);
  const clearCapturedPages = useAssignmentFlowStore((s) => s.clearCapturedPages);
  const removeCapturedPage = useAssignmentFlowStore((s) => s.removeCapturedPage);
  const submitAssignment = useMockDbStore((s) => s.submitAssignment);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const existing = drafts[assignmentId];

  const [text, setText] = useState(
    existing?.text ??
      'Persona: Nguyễn Minh Anh (21 tuổi, sinh viên CNTT). Khó khăn chính là hay quên hạn nộp khi học nhiều lớp song song. Quyết định thiết kế 1: Đưa khối Bài tập sắp đến hạn lên ngay Trang chủ...'
  );
  const [attachments, setAttachments] = useState<string[]>(
    // Demo files only exist in offline mode; with the API every attachment is a real upload.
    existing?.attachments ?? (APP_CONFIG.useMockApi ? ['Persona_MinhAnh.pdf (1,8 MB)'] : [])
  );
  const [linkInput, setLinkInput] = useState(existing?.link ?? '');
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isLateDemo, setIsLateDemo] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);

  const allAttachments = [...attachments, ...capturedPages.map((p) => p.name)];

  const handleAddLink = () => {
    if (!linkInput.trim()) {
      showPreset('required', 'Vui lòng nhập đường dẫn Figma / Drive');
      return;
    }
    setAttachments((prev) => [...prev, `Link: ${linkInput.trim()}`]);
    setLinkInput('');
    showPreset('link');
  };

  const handleSaveDraft = () => {
    saveEssayDraft(assignmentId, { text, attachments: allAttachments, link: linkInput });
    showToast('Đã lưu bản nháp lúc 09:40', 'success');
  };

  const handleConfirmSubmit = async () => {
    setConfirmOpen(false);
    let late = isLateDemo;
    if (!APP_CONFIG.useMockApi && capturedPages.length > 0) {
      // Photos are uploaded to the API with the essay, then the store reloads assignments.
      const link = attachments
        .filter((a) => a.startsWith('Link: https://'))
        .map((a) => a.slice('Link: '.length))[0];
      try {
        setSubmitting('Đang chuẩn bị bài nộp…');
        const result = await submitEssayWithPhotos(
          assignmentId,
          { content: text, link, pages: capturedPages },
          (done, total) => setSubmitting(`Đang tải ảnh lên… ${done}/${total}`)
        );
        late = result.late;
        await refreshAssignments().catch(() => undefined);
      } catch (e) {
        setSubmitting(null);
        showToast(e instanceof Error ? e.message : 'Không nộp được bài, vui lòng thử lại', 'error');
        return;
      }
      setSubmitting(null);
    } else {
      submitAssignment(assignmentId, text);
    }
    clearCapturedPages();
    router.replace({
      pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_SUCCESS,
      params: { late: late ? '1' : '0' },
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
                  onPress={() => router.push(ROUTES.STUDENT_ASSIGNMENTS.ESSAY_CAMERA)}
                />
              </View>
              <View className="flex-1">
                <Button
                  label="Tải tệp PDF"
                  variant="secondary"
                  size="md"
                  leftIcon={<FileUp size={17} color={NetHocColors.primary} />}
                  onPress={() => {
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

          {submitting ? (
            <Card className="flex-row items-center gap-3 border-primary/30 bg-primary-soft/30">
              <ActivityIndicator color={NetHocColors.primary} />
              <Text className="text-[13px] font-semibold text-primary">{submitting}</Text>
            </Card>
          ) : null}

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
                  {idx >= attachments.length ? (
                    <Image
                      source={{ uri: capturedPages[idx - attachments.length]?.uri }}
                      style={{ width: 40, height: 40, borderRadius: 8 }}
                      contentFit="cover"
                    />
                  ) : (
                    <Paperclip size={16} color={NetHocColors.primary} />
                  )}
                  <Text className="flex-1 text-[13px] font-medium text-ink-primary" numberOfLines={1}>
                    {file}
                  </Text>
                  <Pressable
                    onPress={() =>
                      idx < attachments.length
                        ? setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        : removeCapturedPage(idx - attachments.length)
                    }
                    hitSlop={8}>
                    <Trash2 size={16} color={NetHocColors.error} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>

        <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
          <Button
            label="Nộp bài làm"
            loading={submitting !== null}
            disabled={submitting !== null}
            onPress={() => {
              if (!text.trim() && allAttachments.length === 0) {
                showPreset('required', 'Vui lòng nhập nội dung hoặc đính kèm ít nhất 1 tệp');
                return;
              }
              setConfirmOpen(true);
            }}
          />
        </View>
      </KeyboardAvoidingView>

      {/* F035 — Xác nhận nộp bài (Đúng hạn / Nộp muộn) */}
      <ConfirmModal
        visible={confirmOpen}
        title={isLateDemo ? 'Xác nhận nộp bài muộn?' : 'Xác nhận nộp bài?'}
        description={
          isLateDemo
            ? 'Thời điểm nộp: 00:35 ngày 15/10 (muộn 36 phút so với hạn). Bài làm sẽ được đánh dấu nộp muộn.'
            : `Thời điểm nộp: 20:35 ngày 14/10 (đúng hạn) với ${allAttachments.length} tệp đính kèm.`
        }
        confirmLabel="Nộp bài ngay"
        cancelLabel="Kiểm tra lại"
        confirmVariant={isLateDemo ? 'danger' : 'primary'}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}
