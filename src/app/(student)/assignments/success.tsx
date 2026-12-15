import { Page, Hint, Result } from '@/components/layout/Resource';
import { useResource } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';

/**
 * F036 — Nộp bài thành công (Nộp đúng hạn / Nộp muộn)
 */
export default function EssaySubmitSuccessScreen() {
  const { id, submissionId, late } = useLocalSearchParams<{
    id?: string; submissionId?: string; late?: string;
  }>();
  if (APP_CONFIG.useMockApi)
    return <Success title="Phác thảo chân dung người dùng" late={late === '1'} timestamp={late === '1' ? '00:35 ngày 15/10' : '20:35 ngày 14/10'} />;
  return <SavedSubmission id={id} submissionId={submissionId} />;
}

function SavedSubmission({ id, submissionId }: { id?: string; submissionId?: string }) {
  const query = useResource<{
    title: string;
    submissions: { id: string; late: boolean; createdAt: string; grades: { state: string }[] }[];
  }>('/assignments/' + id, !!id && !!submissionId);
  const assignment = query.data;
  const submission = assignment?.submissions.find((s) => s.id === submissionId);
  if (!id || !submissionId || !submission || !assignment) {
    return (
      <Page title="Kết quả nộp bài">
        {!id || !submissionId || (assignment && !submission) ? <Hint>Không tìm thấy bài đã nộp.</Hint>
          : <Result query={query}>{() => null}</Result>}
      </Page>
    );
  }
  const timestamp = new Date(submission.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const state = submission.grades[0]?.state;
  return <Success
    title={assignment.title}
    late={submission.late}
    timestamp={timestamp}
    status={state === 'published' ? 'Đã chấm' : state === 'returned' ? 'Trả làm lại' : 'Chờ giảng viên chấm'}
  />;
}

function Success({ title, late, timestamp, status = 'Chờ giảng viên chấm' }: {
  title: string; late: boolean; timestamp: string; status?: string;
}) {
  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-6 pt-16">
        <View className="items-center gap-4">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-success-soft">
            <CheckCircle2 size={42} color={NetHocColors.success} />
          </View>

          <Badge
            label={(late ? 'Đã nộp muộn' : 'Nộp đúng hạn') + ' · ' + timestamp}
            tone={late ? 'warning' : 'success'}
          />

          <Text className="text-center text-[26px] font-bold text-ink-primary">
            Nộp bài thành công!
          </Text>
          <Text className="text-center text-[14px] leading-[21px] text-ink-secondary">
            Bài làm của bạn đã được lưu an toàn và gửi tới giảng viên. Bạn sẽ nhận thông báo ngay
            khi có điểm và nhận xét.
          </Text>

          <Card bordered={false} className="mt-4 w-full gap-2.5">
            <View className="flex-row justify-between">
              <Text className="text-[13px] text-ink-secondary">Bài tập</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">
                {title}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-[13px] text-ink-secondary">Trạng thái</Text>
              <Text className="text-[13px] font-semibold text-success">{status}</Text>
            </View>
          </Card>
        </View>

        <View className="gap-2.5">
          <Button
            label="Về danh sách bài tập"
            onPress={() => router.replace({
              pathname: ROUTES.STUDENT_TABS.ASSIGNMENTS,
              params: { status: 'submitted' },
            })}
          />
          <Button
            label="Về trang chủ"
            variant="outline"
            onPress={() => router.replace(ROUTES.STUDENT_TABS.HOME)}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
