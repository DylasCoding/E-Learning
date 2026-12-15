import { useAssignmentFlowStore } from '@/features/assignments/store/useAssignmentFlowStore';
import { Attachments, type Meta } from '@/components/ui/Attachments';
import { Result } from '@/components/layout/Resource';
import { useResource } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Paperclip } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type EssayPreviewStatus = 'todo' | 'submitted' | 'returned' | 'graded';

/**
 * F032 — Chi tiết bài tập tự luận (4 trạng thái: Chưa nộp · Đã nộp · Trả lại làm lại · Đã chấm)
 * Khớp Figma node 759:23716
 */
export default function EssayDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <EssayDetail key={id} id={id} />;
}

function EssayDetail({ id }: { id?: string }) {
  const demo = APP_CONFIG.useMockApi;
  const assignments = useMockDbStore((s) => s.assignments);
  const drafts = useAssignmentFlowStore((s) => s.essayDrafts);
  const showPreset = useToastStore((s) => s.showPreset);
  const demoWork = assignments.find((a) => a.id === id) ?? assignments[0];
  const details = useResource<{
    draft?: {content:string;updatedAt:string;files:Meta[]} | null;
    id: string; title: string; instructions: string; dueAt: string; resubmit: boolean;
    class: { name: string; lecturer: { fullName: string } };
    submissions: { sourceDraftId?: string; id: string; content: string; link?: string; createdAt: string; late: boolean;
      files: Meta[]; grades: { state: string; score: number; feedback: string }[];
    }[];
  }>('/assignments/' + id, !demo && !!id, 15000);
  const latest = details.data?.submissions[0];
  const grade = latest?.grades[0];
  const stamp = (value: string) => {
    const when = new Date(value);
    const timeZone = 'Asia/Ho_Chi_Minh';
    return when.toLocaleTimeString('en-GB',{timeZone,hour:'2-digit',minute:'2-digit'}) + ' · ' + when.toLocaleDateString('en-GB',{timeZone});
  };
  const initialStatus: EssayPreviewStatus =
    demoWork?.status === 'graded' ? 'graded' : demoWork?.status === 'submitted' ? 'submitted'
      : demoWork?.status === 'returned' ? 'returned' : 'todo';
  const [previewStatus, setViewStatus] = useState<EssayPreviewStatus>(initialStatus);
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const viewStatus = demo ? previewStatus : grade?.state === 'published' ? 'graded'
    : grade?.state === 'returned' ? 'returned' : latest ? 'submitted' : 'todo';
  const assignment = demo ? demoWork : details.data && {
    id: details.data.id,
    title: details.data.title,
    className: details.data.class.name,
    dueDateLabel: stamp(details.data.dueAt),
    maxScore: 10,
    score: grade?.score,
    feedback: grade?.feedback,
  };
  const privateDraft = details.data?.draft;
  const savedDraft = demo && assignment ? drafts[assignment.id] : privateDraft ? {
    text: privateDraft.content, attachments:privateDraft.files,
    savedAt: stamp(privateDraft.updatedAt),
  } : undefined;
  const canCompose = demo || !latest || details.data?.resubmit || viewStatus === 'returned';

  return (
    <ScreenContainer className="bg-background">
      {/* Borderless top header matching Figma F032 */}
      <View className="h-[56px] flex-row items-center gap-3 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-6 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <Text className="text-[14px] font-semibold text-ink-primary">Chi tiết bài tập</Text>
      </View>

      {!assignment ? id ? <Result query={details}>{() => null}</Result> : <Text>Không tìm thấy bài tập.</Text> :
      <View className="flex-1 justify-between">
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 28, gap: 20 }}
          showsVerticalScrollIndicator={false}>
          <View className="gap-5">
            <Badge label={demo ? 'Tự luận · Bài tập 03' : 'Tự luận'} tone="primary" />
            <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-ink-primary">
              {assignment.title}
            </Text>
            <Text className="text-[13px] text-ink-secondary">
              {assignment.className} · {demo ? 'GV Lý Quỳnh Trân' : 'GV '+details.data?.class.lecturer.fullName}
            </Text>
          </View>

          {/* State switcher for previewing all 4 F032 Figma states */}
          {demo && <View className="flex-row flex-wrap gap-1.5">
            {(
              [
                { key: 'todo', label: 'Chưa nộp' },
                { key: 'submitted', label: 'Đã nộp' },
                { key: 'returned', label: 'Trả làm lại' },
                { key: 'graded', label: 'Đã chấm' },
              ] as const
            ).map((s) => (
              <Pressable
                key={s.key}
                onPress={() => setViewStatus(s.key)}
                className={cn(
                  'rounded-full px-3 py-1',
                  viewStatus === s.key ? 'bg-primary' : 'bg-surface'
                )}>
                <Text
                  className={cn(
                    'text-[11px] font-semibold',
                    viewStatus === s.key ? 'text-white' : 'text-ink-secondary'
                  )}>
                  {s.label}
                </Text>
              </Pressable>
            ))}
          </View>}

          {/* Meta White Card */}
          <View className="gap-3 rounded-[20px] bg-surface p-4">
            <View className="flex-row gap-4">
              <Text className="w-[68px] text-[13px] text-ink-secondary">Hạn nộp</Text>
              <Text className="flex-1 text-[13px] font-semibold text-ink-primary">
                {assignment.dueDateLabel}
              </Text>
            </View>
            <View className="flex-row gap-4">
              <Text className="w-[68px] text-[13px] text-ink-secondary">Điểm tối đa</Text>
              <Text className="flex-1 text-[13px] font-semibold text-ink-primary">
                {assignment.maxScore} điểm
              </Text>
            </View>
            <View className="flex-row gap-4">
              <Text className="w-[68px] text-[13px] text-ink-secondary">Hình thức</Text>
              <Text className="flex-1 text-[13px] font-semibold text-ink-primary">
                Văn bản, ảnh hoặc PDF
              </Text>
            </View>
          </View>

          {/* Đề bài */}
          <View className="gap-2.5">
            <Text className="text-[18px] font-bold text-ink-primary">Đề bài</Text>
            <Text className="text-[14px] leading-[22px] text-ink-primary">
              {demo ? 'Chọn một ứng dụng học tập bạn thường sử dụng. Xây dựng một chân dung người dùng gồm mục tiêu, khó khăn và thói quen học tập. Phác thảo trên giấy hoặc Figma. Giải thích 2 quyết định thiết kế giúp giải quyết nhu cầu của người dùng (150–200 từ).'
                : details.data?.instructions}
            </Text>

            {demo && <Pressable
              onPress={() => showPreset('pdf')}
              className="mt-1 flex-row items-center gap-3 rounded-[14px] bg-slate-100 p-3.5 active:opacity-85">
              <Paperclip size={18} color={NetHocColors.textSecondary} />
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-ink-primary">Huong_dan_persona.pdf</Text>
                <Text className="text-[11px] text-ink-secondary">
                  Tài liệu của GV · PDF · 1,2 MB
                </Text>
              </View>
              <Check size={18} color={NetHocColors.textMuted} />
            </Pressable>}
          </View>

          {/* Bài làm của tôi */}
          <View className="gap-2.5">
            <Text className="text-[18px] font-bold text-ink-primary">Bài làm của tôi</Text>

            {viewStatus === 'todo' ? (
              <View className="gap-1.5 rounded-[16px] bg-surface p-4">
                <Badge
                  label={savedDraft ? `Bản nháp · Lưu lúc ${savedDraft.savedAt}` : 'Chưa nộp bài'}
                  tone={savedDraft ? 'primary' : 'warning'}
                />
                <Text className="text-[13px] text-ink-secondary">
                  {savedDraft
                    ? savedDraft.text || `${savedDraft.attachments.length} tệp đính kèm trong bản nháp.`
                    : 'Bạn chưa nộp bài làm. Nhấn "Soạn bài làm" để nhập văn bản, chụp ảnh hoặc đính kèm PDF.'}
                </Text>
              </View>
            ) : null}

            {viewStatus === 'submitted' ? (
              <View className="gap-2 rounded-[16px] border border-success/30 bg-success-soft/40 p-4">
                <Badge label={demo || !latest ? 'Đã nộp đúng hạn · 20:35 ngày 14/10'
                  : (latest.late ? 'Đã nộp muộn' : 'Đã nộp đúng hạn') + ' · ' + stamp(latest.createdAt)}
                  tone={latest?.late ? 'warning' : 'success'} />
                <Text className="text-[13px] text-ink-primary">
                  Bài làm của bạn đã được gửi tới giảng viên và đang chờ chấm điểm.
                </Text>
              </View>
            ) : null}

            {viewStatus === 'returned' ? (
              <View className="gap-2 rounded-[16px] border border-danger/30 bg-danger-soft/40 p-4">
                <Badge label="Giảng viên trả lại để làm lại" tone="danger" />
                <Text className="text-[13px] leading-[19px] text-ink-primary">
                  Nhận xét GV: {demo ? 'Phần giải thích 2 quyết định thiết kế còn sơ sài. Em bổ sung thêm dẫn chứng từ khảo sát người dùng và nộp lại nhé.'
                    : grade?.feedback}
                </Text>
              </View>
            ) : null}

            {viewStatus === 'graded' ? (
              <View className="gap-2.5 rounded-[16px] bg-surface p-4">
                <View className="flex-row items-center justify-between">
                  <Badge label="Đã chấm điểm" tone="success" />
                  <Text className="text-[22px] font-bold text-primary">
                    {assignment.score ?? 9.0} / {assignment.maxScore}
                  </Text>
                </View>
                <Text className="text-[13px] leading-[20px] text-ink-secondary">
                  Nhận xét GV: {assignment.feedback ?? (demo ? 'Chân dung người dùng rõ ràng, lý giải quyết định thiết kế thuyết phục.' : '—')}
                </Text>
              </View>
            ) : null}
          </View>
          {!demo && latest && <>
            <View className="gap-2 rounded-[16px] bg-surface p-4">
              <Text selectable>{latest.content}</Text>
              {latest.link && <Text selectable>{latest.link}</Text>}
              <Attachments kind="submission" id={latest.id} files={latest.files} editable={!grade && !latest.sourceDraftId} />
            </View>
            {submissionOpen && details.data?.submissions.slice(1).map((submission) => (
              <View key={submission.id} className="gap-2 rounded-[16px] bg-surface p-4">
                <Text className="text-[12px] text-ink-secondary">{stamp(submission.createdAt)}</Text>
                <Text selectable>{submission.content}</Text>
                {submission.link && <Text selectable>{submission.link}</Text>}
                <Attachments kind="submission" id={submission.id} files={submission.files} editable={false} />
              </View>
            ))}
          </>}
        </ScrollView>

        <View className="bg-background px-5 pt-4" style={{paddingBottom:Platform.OS==='web'?44:16}}>
          <Button size="lg"
            label={
              viewStatus === 'returned'
                ? 'Chỉnh sửa & nộp lại'
                : viewStatus === 'submitted'
                  ? canCompose ? 'Chỉnh sửa bài làm' : 'Xem bài nộp'
                  : viewStatus === 'graded'
                    ? 'Xem bài đã chấm'
                    : 'Soạn bài làm'
            }
            onPress={() => {
              if (!canCompose) {
                setSubmissionOpen((open) => !open);
                return;
              }
              router.push({
                pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_COMPOSE,
                params: { id: assignment.id },
              });
            }}
          />
        </View>
      </View>}
    </ScreenContainer>
  );
}
