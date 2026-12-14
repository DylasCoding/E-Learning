import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Archive, Copy } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, ConfirmModal, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

/**
 * F055-S (Cài đặt lớp học) + F055-A (Lưu trữ lớp — Xác nhận)
 */
export default function LecturerClassSettingsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const archiveClass = useMockDbStore((s) => s.archiveClass);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const cls = classes.find((c) => c.id === id) ?? classes[0];
  const [className, setClassName] = useState(cls.name);
  const [requireApprove, setRequireApprove] = useState(true);
  const [allowComments, setAllowComments] = useState(true);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const handleArchive = () => {
    archiveClass(cls.id);
    setArchiveOpen(false);
    showToast(`Đã lưu trữ lớp ${cls.name}`, 'info');
    router.replace(ROUTES.LECTURER_TABS.CLASSES);
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="h-12 flex-row items-center gap-2 px-5">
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
        <Text className="text-[16px] font-bold text-ink-primary">Cài đặt lớp học</Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-3"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <TextField label="Tên lớp học" value={className} onChangeText={setClassName} />

        <View className="flex-row items-center justify-between rounded-[16px] bg-primary-soft p-4">
          <View>
            <Text className="text-[12px] font-semibold text-ink-secondary">Mã tham gia lớp</Text>
            <Text className="text-[22px] font-bold tracking-[2px] text-primary">{cls.code}</Text>
          </View>
          <Button
            label="Sao chép"
            size="sm"
            fullWidth={false}
            leftIcon={<Copy size={15} color={NetHocColors.white} />}
            onPress={() => showPreset('copy', `Đã sao chép mã lớp ${cls.code}`)}
          />
        </View>

        <View className="gap-4 rounded-[18px] bg-surface p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[14px] font-bold text-ink-primary">Duyệt sinh viên vào lớp</Text>
              <Text className="text-[12px] text-ink-secondary">
                Kiểm duyệt yêu cầu trước khi sinh viên thấy tài liệu lớp
              </Text>
            </View>
            <Switch value={requireApprove} onValueChange={setRequireApprove} />
          </View>

          <View className="h-px bg-border" />

          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[14px] font-bold text-ink-primary">
                Cho phép bình luận bảng tin
              </Text>
              <Text className="text-[12px] text-ink-secondary">
                Sinh viên có thể đặt câu hỏi dưới mỗi thông báo
              </Text>
            </View>
            <Switch value={allowComments} onValueChange={setAllowComments} />
          </View>
        </View>

        <Button
          label="Lưu cài đặt"
          onPress={() => {
            showToast('Đã lưu cài đặt lớp học', 'success');
            router.back();
          }}
        />

        <Button
          label="Lưu trữ lớp học"
          variant="danger"
          leftIcon={<Archive size={18} color={NetHocColors.white} />}
          onPress={() => setArchiveOpen(true)}
        />
      </ScrollView>

      <ConfirmModal
        visible={archiveOpen}
        title="Lưu trữ lớp học này?"
        description={`Lớp "${cls.name}" sẽ được chuyển sang mục Đã lưu trữ. Sinh viên vẫn có thể xem lại tài liệu cũ nhưng không thể nộp bài mới.`}
        confirmLabel="Lưu trữ lớp"
        cancelLabel="Hủy"
        confirmVariant="danger"
        onConfirm={handleArchive}
        onCancel={() => setArchiveOpen(false)}
      />
    </ScreenContainer>
  );
}
