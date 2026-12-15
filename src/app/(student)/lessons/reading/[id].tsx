import { Reading } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

/**
 * F026 — Bài học dạng đọc (Đang đọc · Đã học)
 */
export default function ReadingLessonScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Reading format="reading" />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const lessons = useMockDbStore((s) => s.lessons);
  const completeLesson = useMockDbStore((s) => s.completeLesson);
  const showToast = useToastStore((s) => s.show);

  const lesson = lessons.find((l) => l.id === id) ?? lessons[2] ?? lessons[0];
  const isDone = lesson.status === 'completed';

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Bài học dạng đọc"
        rightSlot={
          <Badge label={isDone ? 'Đã học' : 'Đang đọc'} tone={isDone ? 'success' : 'primary'} />
        }
      />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <View className="gap-1.5">
          <Text className="text-[12px] font-semibold text-primary">{lesson.chapterTitle}</Text>
          <Text className="text-[22px] font-bold leading-[30px] text-ink-primary">
            {lesson.title}
          </Text>
          <Text className="text-[12px] text-ink-secondary">Thời gian đọc ước tính: 7 phút</Text>
        </View>

        <Card className="gap-3.5">
          <Text className="text-[15px] font-bold text-ink-primary">
            1. Mục tiêu của Usability Testing
          </Text>
          <Text className="text-[14px] leading-[23px] text-ink-secondary">
            Kiểm thử khả dụng giúp phát hiện sớm các điểm nghẽn trong luồng thao tác trước khi bước
            vào giai đoạn lập trình tốn kém. Chỉ cần 5 người dùng tiêu biểu đã có thể phát hiện tới
            85% vấn đề lớn về giao diện.
          </Text>

          <Text className="text-[15px] font-bold text-ink-primary">
            2. Quy trình 4 bước chuẩn bị kịch bản
          </Text>
          <Text className="text-[14px] leading-[23px] text-ink-secondary">
            • Xác định 3–5 nhiệm vụ cốt lõi (ví dụ: tham gia lớp học, nộp bài tự luận).{'\n'}• Soạn
            tình huống tự nhiên, tránh dùng từ ngữ gợi ý tên nút bấm.{'\n'}• Ghi nhận thời gian hoàn
            thành, số lần bấm nhầm và phản hồi cảm xúc.{'\n'}• Tổng hợp ưu tiên sửa lỗi theo mức độ
            ảnh hưởng.
          </Text>
        </Card>

        {isDone ? (
          <Button
            label="Chuyển sang bài PDF tiếp theo"
            onPress={() =>
              router.replace({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: 'les-4' } })
            }
          />
        ) : (
          <Button
            label="Đánh dấu đã hoàn thành bài đọc"
            leftIcon={<CheckCircle2 size={18} color={NetHocColors.white} />}
            onPress={() => {
              completeLesson(lesson.id);
              showToast('Đã đánh dấu hoàn thành bài đọc', 'success');
            }}
          />
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
