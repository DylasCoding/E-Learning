import { ClassForm } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Archive } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

export default function LecturerClassSettingsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <ClassForm />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const updateClass = useMockDbStore((s) => s.updateClass);
  const archiveClass = useMockDbStore((s) => s.archiveClass);
  const showToast = useToastStore((s) => s.show);

  const cls = useMemo(
    () => classes.find((c) => c.id === id) ?? classes[0],
    [classes, id]
  );

  const [className, setClassName] = useState(cls?.name ?? 'Toán cao cấp');
  const [description, setDescription] = useState(
    `Học phần ${cls?.name ?? 'Toán cao cấp'}. Bài giảng, bài tập và thông báo dành cho lớp ${cls?.code ?? 'MAT101.01'}.`
  );
  const [courseCode, setCourseCode] = useState(cls?.code ?? 'MAT101.01');
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);

  if (!cls) return null;

  const handleSave = () => {
    if (!className.trim()) {
      showToast('Tên lớp không được để trống.', 'error');
      return;
    }
    updateClass(cls.id, {
      name: className.trim(),
      code: courseCode.trim() || cls.code,
    });
    showToast('Đã lưu thay đổi cài đặt lớp học.', 'success');
    router.back();
  };

  const handleConfirmArchive = () => {
    archiveClass(cls.id);
    setArchiveModalOpen(false);
    showToast(`Đã chuyển ${cls.name} sang Lớp đã lưu trữ.`, 'success');
    router.replace({
      pathname: ROUTES.LECTURER_TABS.CLASSES,
      params: { view: 'archived' },
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          Cài đặt lớp học
        </Text>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Class Info Banner */}
        <View className="bg-[#dbeafe] rounded-[20px] p-4 gap-3">
          <Text className="text-[17px] font-bold text-[#0f172a]">
            {cls.code} – {cls.name}
          </Text>
          <Text className="text-[12px] text-[#475569]">{cls.studentCount} sinh viên</Text>
        </View>

        {/* Tên lớp */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-semibold text-[#0f172a]">Tên lớp</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              value={className}
              onChangeText={setClassName}
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Mô tả lớp */}
        <View className="gap-2">
          <Text className="text-[14px] font-semibold text-[#0f172a]">Mô tả lớp</Text>
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-[14px] min-h-[128px]">
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              className="text-[14px] text-[#0f172a] leading-[20px] min-h-[100px]"
            />
          </View>
        </View>

        {/* Mã học phần */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-semibold text-[#0f172a]">Mã học phần</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              value={courseCode}
              onChangeText={setCourseCode}
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Thành viên card */}
        <Pressable
          onPress={() =>
            router.push({ pathname: ROUTES.LECTURER_CLASS.STUDENTS, params: { id: cls.id } })
          }
          className="bg-white rounded-[20px] p-4 flex-row items-center justify-between"
        >
          <Text className="text-[12px] text-[#475569]">Thành viên</Text>
          <Text className="text-[14px] font-semibold text-[#0f172a]">
            {cls.studentCount} sinh viên
          </Text>
        </Pressable>

        {/* Lưu trữ lớp học */}
        <View className="gap-2">
          <Pressable
            onPress={() => setArchiveModalOpen(true)}
            className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Lưu trữ lớp học</Text>
          </Pressable>
          <Text className="text-[12px] text-[#475569] leading-[18px]">
            Chuyển lớp sang danh sách lưu trữ, không xóa nội dung lớp.
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Primary Action */}
      <View className="bg-[#f8fafc] px-5 py-4">
        <Pressable
          onPress={handleSave}
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">Lưu thay đổi</Text>
        </Pressable>
      </View>

      {/* F055-A: Confirm Archive Modal matching Figma */}
      <Modal
        visible={archiveModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setArchiveModalOpen(false)}
      >
        <View className="flex-1 bg-[#0f172a]/50 items-center justify-center px-5">
          <View className="bg-white border border-[#e2e8f0] rounded-[16px] p-6 w-full gap-4">
            <View className="flex-row items-center gap-3">
              <View className="w-[44px] h-[44px] rounded-[12px] bg-[#dbeafe] items-center justify-center">
                <Archive size={22} color={NetHocColors.primary} />
              </View>
              <Text className="flex-1 text-[18px] font-bold text-[#0f172a]">
                Lưu trữ lớp học?
              </Text>
            </View>

            <Text className="text-[14px] text-[#475569] leading-[20px]">
              {cls.code} – {cls.name} sẽ chuyển sang Lớp đã lưu trữ. Bài giảng, bài tập, bài nộp và
              điểm vẫn được giữ nguyên. Thao tác này không xóa dữ liệu.
            </Text>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setArchiveModalOpen(false)}
                className="flex-1 h-[52px] rounded-[12px] border border-[#2563eb] items-center justify-center"
              >
                <Text className="text-[14px] text-[#2563eb]">Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmArchive}
                className="flex-1 h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
              >
                <Text className="text-[14px] font-semibold text-white">Lưu trữ lớp</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
