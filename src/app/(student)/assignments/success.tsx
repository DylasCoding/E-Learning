import { Page, Hint, Result } from '@/components/layout/Resource';
import { useResource, useWrite } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Paperclip } from 'lucide-react-native';
import { Image } from 'expo-image';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { errorMessage } from '@/services/api/query';
import type { Meta } from '@/components/ui/Attachments';
import { Platform, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

/**
 * F036 — Nộp bài thành công (Nộp đúng hạn / Nộp muộn)
 */
export default function EssaySubmitSuccessScreen() {
  const { id, submissionId, late } = useLocalSearchParams<{
    id?: string;
    submissionId?: string;
    late?: string;
  }>();
  if (APP_CONFIG.useMockApi)
    return (
      <Success
        title="Phác thảo chân dung người dùng"
        late={late === '1'}
        timestamp={late === '1' ? '00:35 ngày 15/10' : '20:35 ngày 14/10'}
      />
    );
  return <SavedSubmission id={id} submissionId={submissionId} />;
}

function SavedSubmission({ id, submissionId }: { id?: string; submissionId?: string }) {
  const query = useResource<{
    title: string;
    dueAt: string;
    serverTime: string;
    draft: unknown;
    submissions: {
      id: string;
      sourceDraftId?: string;
      files: Meta[];
      content: string;
      late: boolean;
      createdAt: string;
      grades: { state: string }[];
    }[];
  }>('/assignments/' + id, !!id && !!submissionId);
  const withdraw = useWrite('/submissions/' + submissionId + '/withdraw', () => {
    if (id) router.replace({ pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_DETAIL, params: { id } });
  });
  const assignment = query.data;
  const submission = assignment?.submissions.find((s) => s.id === submissionId);
  if (!id || !submissionId || !submission || !assignment) {
    return (
      <Page title="Kết quả nộp bài">
        {!id || !submissionId || (assignment && !submission) ? (
          <Hint>Không tìm thấy bài đã nộp.</Hint>
        ) : (
          <Result query={query}>{() => null}</Result>
        )}
      </Page>
    );
  }
  const submitted = new Date(submission.createdAt);
  const timeZone = 'Asia/Ho_Chi_Minh';
  const timestamp =
    submitted.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }) +
    ' · ' +
    submitted.toLocaleDateString('en-GB', { timeZone });
  const canWithdraw =
    submission.sourceDraftId &&
    assignment.submissions[0]?.id === submissionId &&
    !assignment.draft &&
    !submission.grades.length &&
    Date.parse(assignment.serverTime) <= Date.parse(assignment.dueAt);
  return (
    <Success
      title={assignment.title}
      late={submission.late}
      timestamp={timestamp}
      files={submission.files}
      content={submission.content}
      cancel={canWithdraw ? () => withdraw.mutate({}) : undefined}
      busy={withdraw.isPending}
      issue={withdraw.error ? errorMessage(withdraw.error) : undefined}
    />
  );
}

function Success({
  title,
  late,
  timestamp,
  files = [],
  content = '',
  cancel,
  busy,
  issue,
}: {
  title: string;
  late: boolean;
  timestamp: string;
  files?: Meta[];
  content?: string;
  cancel?: () => void;
  busy?: boolean;
  issue?: string;
}) {
  const list = () => router.replace(ROUTES.STUDENT_TABS.ASSIGNMENTS);
  return (
    <ScreenContainer bottomSafeArea>
      <ClassHeader
        title="Nộp bài thành công"
        back={() => (router.canGoBack() ? router.back() : list())}
      />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 20 }}
      >
        <View className="items-center gap-3">
          <Image
            source={require('@/assets/figma/essay-sent.svg')}
            style={{ width: 160, height: 198 }}
          />
          <Text className="text-center text-[26px] leading-[38px] font-bold text-ink-primary">
            Bài làm đã được gửi!
          </Text>
          <Text className="text-center text-[14px] leading-5 text-ink-secondary">
            Thêm một việc hoàn thành. Bạn đã làm rất tốt hôm nay.
          </Text>
        </View>
        <Card bordered={false} className="gap-3 rounded-[20px] p-4">
          <Badge
            label={late ? 'Đã nộp muộn' : 'Đã nộp đúng hạn'}
            tone={late ? 'warning' : 'success'}
            className="h-[25px] justify-center"
          />
          <Text className="text-[14px] leading-5 font-semibold text-ink-primary">{title}</Text>
          <View className="flex-row justify-between">
            <Text className="text-[12px] leading-[17px] text-ink-secondary">Thời gian nộp</Text>
            <Text className="text-[13px] leading-[17px] font-semibold text-ink-primary">
              {timestamp}
            </Text>
          </View>
          {files.map((file) => (
            <View
              key={file.id}
              className="min-h-[62px] flex-row gap-3 items-center rounded-xl bg-[#f1f5f9] px-3 py-2"
            >
              <Paperclip size={20} color="#aaa" />
              <View className="flex-1 gap-1">
                <Text className="text-[13px] font-semibold text-ink-primary">
                  {file.filename || file.mime}
                </Text>
                <Text className="text-[11px] text-ink-secondary">
                  {file.mime.split('/')[1].toUpperCase()} · {Math.ceil(file.size / 1024)} KB
                </Text>
              </View>
              <Check size={22} color="#aaa" />
            </View>
          ))}
          {!!content.trim() && (
            <View className="flex-row justify-between">
              <Text className="text-[12px] leading-[17px] text-ink-secondary">
                Nội dung văn bản
              </Text>
              <Text className="text-[13px] leading-[17px] font-semibold text-ink-primary">
                {content.trim().split(/\s+/).length} từ
              </Text>
            </View>
          )}
        </Card>
      </ScrollView>
      <View
        className="gap-2.5 px-5 pt-4"
        style={{ paddingBottom: Platform.OS === 'web' ? 44 : 16 }}
      >
        {issue && <Hint>{issue}</Hint>}
        <Button size="lg" label="Về danh sách bài tập" disabled={busy} onPress={list} />
        {cancel && (
          <Button size="lg" label="Hủy nộp bài" variant="outline" loading={busy} onPress={cancel} />
        )}
      </View>
    </ScreenContainer>
  );
}
