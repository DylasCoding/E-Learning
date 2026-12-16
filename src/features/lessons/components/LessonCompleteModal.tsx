import { CheckCircle2 } from 'lucide-react-native';
import { Modal, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui';

export interface LessonCompleteModalProps {
  visible: boolean;
  lessonTitle: string;
  studentName?: string;
  progress?: { completed: number; total: number };
  onNextLesson?: () => void;
  onAssignment?: () => void;
  onDismiss?: () => void;
  onBackToList: () => void;
}

/**
 * F030 — Hoàn thành bài học — Modal chúc mừng
 */
export function LessonCompleteModal({
  visible,
  lessonTitle,
  studentName,
  progress,
  onNextLesson,
  onAssignment,
  onBackToList,
  onDismiss,
}: LessonCompleteModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss ?? onBackToList}
    >
      <View
        className="flex-1 justify-center px-5"
        style={{ backgroundColor: 'rgba(15,23,42,0.5)' }}
      >
        <Pressable
          accessibilityLabel="Ở lại bài học"
          onPress={onDismiss ?? onBackToList}
          className="absolute inset-0"
        />
        <View className="self-center w-full max-w-[350px] rounded-[20px] bg-white p-6 gap-4">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
              <CheckCircle2 size={24} color="#fff" fill="#2563eb" />
            </View>
            <Text className="flex-1 text-[18px] leading-[22px] font-semibold text-ink-primary">
              Bạn đã hoàn thành bài học!
            </Text>
          </View>
          <Text className="font-sans text-[14px] leading-5 text-ink-secondary">
            Tuyệt lắm{studentName ? ', ' + studentName : ''}! {lessonTitle} đã được đánh dấu đã học.{' '}
            {progress && progress.total > 0
              ? 'Bạn đã hoàn thành ' + progress.completed + '/' + progress.total + ' bài. '
              : ''}
            Tiếp tục giữ nhịp nhé!
          </Text>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                label={onAssignment ? 'Làm bài tập đi kèm' : 'Ở lại bài học'}
                variant="outline"
                style={{ paddingHorizontal: 2 }}
                textClassName="font-sans text-center"
                size="lg"
                onPress={onAssignment ?? onDismiss ?? onBackToList}
              />
            </View>
            <View className="flex-1">
              <Button
                label={onNextLesson ? 'Bài tiếp theo →' : 'Danh sách bài học'}
                style={{ paddingHorizontal: 2 }}
                textClassName="text-center"
                size="lg"
                onPress={onNextLesson ?? onBackToList}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
