import { Award, CheckCircle2 } from 'lucide-react-native';
import { Modal, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';

export interface LessonCompleteModalProps {
  visible: boolean;
  lessonTitle: string;
  onNextLesson?: () => void;
  onDismiss?: () => void;
  onBackToList: () => void;
}

/**
 * F030 — Hoàn thành bài học — Modal chúc mừng
 */
export function LessonCompleteModal({
  visible,
  lessonTitle,
  onNextLesson,
  onBackToList,
  onDismiss,
}: LessonCompleteModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss ?? onBackToList}>
      <Pressable
        onPress={onDismiss ?? onBackToList}
        className="flex-1 items-center justify-center bg-black/55 px-6">
        <Pressable
          onPress={() => {}}
          className="w-full max-w-[350px] items-center rounded-[24px] bg-surface p-6">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-success-soft">
            <Award size={34} color={NetHocColors.success} />
          </View>

          <View className="mt-4 flex-row items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1">
            <CheckCircle2 size={14} color={NetHocColors.primary} />
            <Text className="text-[12px] font-semibold text-primary">Đã lưu tiến độ</Text>
          </View>

          <Text className="mt-3 text-center text-[20px] font-bold text-ink-primary">
            Hoàn thành bài học!
          </Text>
          <Text className="mt-1.5 text-center text-[13px] leading-[20px] text-ink-secondary">
            Bạn đã hoàn thành <Text className="font-semibold text-ink-primary">{lessonTitle}</Text>.
            Tiếp tục giữ vững nhịp học nhé!
          </Text>

          <View className="mt-6 w-full gap-2.5">
            {onNextLesson && <Button label="Học bài tiếp theo" size="md" onPress={onNextLesson} />}
            {onDismiss && <Button label="Ở lại bài học" size="md" variant="ghost" onPress={onDismiss} />}
            <Button
              label="Về danh sách bài học"
              variant="secondary"
              size="md"
              onPress={onBackToList}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
