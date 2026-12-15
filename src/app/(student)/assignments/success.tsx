import { WorkList } from '@/features/assignments';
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
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <WorkList />;
}
function DemoScreen() {
  const { late } = useLocalSearchParams<{ late?: string }>();
  const isLate = late === '1';

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-6 pt-16">
        <View className="items-center gap-4">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-success-soft">
            <CheckCircle2 size={42} color={NetHocColors.success} />
          </View>

          <Badge
            label={isLate ? 'Đã nộp muộn · 00:35 ngày 15/10' : 'Nộp đúng hạn · 20:35 ngày 14/10'}
            tone={isLate ? 'warning' : 'success'}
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
                Phác thảo chân dung người dùng
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-[13px] text-ink-secondary">Trạng thái</Text>
              <Text className="text-[13px] font-semibold text-success">Chờ giảng viên chấm</Text>
            </View>
          </Card>
        </View>

        <View className="gap-2.5">
          <Button
            label="Về danh sách bài tập"
            onPress={() => router.replace(ROUTES.STUDENT_TABS.ASSIGNMENTS)}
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
