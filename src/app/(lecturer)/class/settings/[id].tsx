import { Result } from '@/components/layout/Resource';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { courseTitle, useClass, type Course } from '@/features/classes/services';
import { useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/class-back.svg');

export default function LecturerClassSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = useClass(APP_CONFIG.useMockApi ? '' : id);
  if (APP_CONFIG.useMockApi) return <Settings id={id} />;
  return <Result query={course}>{(saved) => <Settings key={saved.id} id={id} saved={saved} />}</Result>;
}

function Settings({ id, saved }: { id: string; saved?: Course }) {
  const classes = useMockDbStore((s) => s.classes);
  const updateClass = useMockDbStore((s) => s.updateClass);
  const archiveClass = useMockDbStore((s) => s.archiveClass);
  const showToast = useToastStore((s) => s.show);

  const cls = useMemo(
    () => saved ? { ...saved, studentCount: saved._count.enrollments } : classes.find((c) => c.id === id) ?? classes[0],
    [classes, id, saved]
  );

  const [className, setClassName] = useState(cls?.name ?? 'Toán cao cấp');
  const [description, setDescription] = useState(
    saved?.description ?? `Học phần ${cls?.name ?? 'Toán cao cấp'}. Bài giảng, bài tập và thông báo dành cho lớp ${cls?.code ?? 'MAT101.01'}.`
  );
  const [courseCode, setCourseCode] = useState(saved?.courseCode ?? cls?.code ?? '');
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);

  const [advanced, setAdvanced] = useState(false);
  const [extra, setExtra] = useState({
    subject: saved?.subject ?? '', semester: saved?.semester ?? '', room: saved?.room ?? '',
    scheduleText: saved?.scheduleText ?? '', autoJoin: saved?.autoJoin ?? false,
  });
  const save = useWrite<Course>('/classes/' + id, (updated) => {
    if (updated.archived) {
      setArchiveModalOpen(false);
      showToast(`Đã chuyển ${updated.name} sang Lớp đã lưu trữ.`, 'success');
      router.replace({ pathname: ROUTES.LECTURER_TABS.CLASSES, params: { view: 'archived' } });
    } else {
      showToast('Đã lưu thay đổi cài đặt lớp học.', 'success');
      router.back();
    }
  }, 'patch');
  if (!cls) return null;
  if (saved?.archived) return <ScreenContainer className="p-5">
    <Text className="text-ink-primary">Lớp đã lưu trữ</Text>
    <Pressable onPress={() => router.back()}><Text className="py-4 text-primary">Quay lại</Text></Pressable>
  </ScreenContainer>;
  const displayName = courseTitle(cls);

  const handleSave = () => {
    if (!className.trim()) {
      showToast('Tên lớp không được để trống.', 'error');
      return;
    }
    if (saved) {
      save.mutate({ ...extra, name: className.trim(), description: description.trim(), courseCode: courseCode.trim() });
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
    if (saved) {
      save.mutate({ archived: true });
      return;
    }
    archiveClass(cls.id);
    setArchiveModalOpen(false);
    showToast(`Đã chuyển ${cls.name} sang Lớp đã lưu trữ.`, 'success');
    router.replace({
      pathname: ROUTES.LECTURER_TABS.CLASSES,
      params: { view: 'archived' },
    });
  };

  return (
    <ScreenContainer className="flex-1 bg-white" bottomSafeArea>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[24px] h-[44px] items-start justify-center" hitSlop={10}
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          Cài đặt lớp học
        </Text>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, gap: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Class Info Banner */}
        <View className="bg-[#dbeafe] rounded-[20px] p-4 gap-3 min-h-[100px]">
          <Text className={archiveModalOpen ? "text-[17px] font-bold text-[#0f172a]" : "text-[12px] leading-[17px] text-[#0f172a]"}>
            {displayName}
          </Text>
          <Text className="font-sans text-[12px] text-[#475569]">{cls.studentCount} sinh viên</Text>
        </View>

        {/* Tên lớp */}
        <View className="gap-1.5">
          <Text className="text-[13px] leading-[18px] font-semibold text-[#0f172a]">Tên lớp</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              accessibilityLabel="Tên lớp" maxLength={160}
              value={className}
              onChangeText={setClassName}
              className="font-sans text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Mô tả lớp */}
        <View className="gap-2">
          <Text className="text-[14px] leading-[18px] font-semibold text-[#0f172a]">Mô tả lớp</Text>
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-[14px] min-h-[128px]">
            <TextInput
              accessibilityLabel="Mô tả lớp" maxLength={2000}
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              className="font-sans text-[14px] text-[#0f172a] leading-[20px] min-h-[98px]"
            />
          </View>
        </View>

        {/* Mã học phần */}
        <View className="gap-1.5">
          <Text className="text-[13px] leading-[18px] font-semibold text-[#0f172a]">Mã học phần</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              accessibilityLabel="Mã học phần" maxLength={60}
              value={courseCode}
              onChangeText={setCourseCode}
              className="font-sans text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Thành viên card */}
        {!archiveModalOpen ? (
        <Pressable
          onPress={() =>
            router.push({ pathname: ROUTES.LECTURER_CLASS.STUDENTS, params: { id: cls.id } })
          }
          className="bg-white rounded-[20px] p-4 flex-row items-center justify-between"
        >
          <Text className="font-sans text-[12px] text-[#475569]">Thành viên</Text>
          <Text className="text-[14px] font-semibold text-[#0f172a]">
            {cls.studentCount} sinh viên
          </Text>
        </Pressable>

        ) : (
          <View className="bg-white rounded-[20px] p-4 gap-3">
            <Text className="text-[17px] font-bold text-ink-primary">Lưu trữ lớp học</Text>
            <Text className="font-sans text-[14px] leading-[20px] text-ink-secondary">Giữ nội dung lớp để tra cứu khi học phần kết thúc.</Text>
          </View>
        )}

        {!archiveModalOpen && <View className="gap-2">
          <Pressable
            disabled={save.isPending} onPress={() => { save.reset(); setArchiveModalOpen(true); }}
            className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Lưu trữ lớp học</Text>
          </Pressable>
        </View>}
        {saved && !archiveModalOpen && (
          <View className="gap-3">
            <Pressable onPress={() => setAdvanced(!advanced)}>
              <Text className="font-sans text-[14px] text-primary py-3">Học kỳ, lịch học và quyền tham gia {advanced ? '⌃' : '⌄'}</Text>
            </Pressable>
            {advanced && <>
              {([['subject', 'Môn học', 160], ['semester', 'Học kỳ', 160], ['room', 'Phòng học', 120],
                ['scheduleText', 'Lịch học', 240]] as const).map(([key, label, limit]) => (
                <View key={key} className="gap-1.5">
                  <Text className="text-[13px] font-semibold text-ink-primary">{label}</Text>
                  <TextInput accessibilityLabel={label} value={extra[key]} maxLength={limit}
                    className="font-sans h-[48px] px-3 rounded-[12px] bg-white border border-border text-[14px]"
                    onChangeText={(value) => setExtra((old) => ({ ...old, [key]: value }))} />
                </View>
              ))}
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[14px] text-ink-primary">Tự động duyệt sinh viên</Text>
                <Switch value={extra.autoJoin} onValueChange={(autoJoin) => setExtra({ ...extra, autoJoin })} />
              </View>
            </>}
          </View>
        )}
      </ScrollView>

      {/* Fixed Primary Action */}
      <View className="bg-[#f8fafc] px-5 pt-4 pb-[44px]">
        {save.error && !archiveModalOpen && <Text accessibilityRole="alert" className="text-danger">{errorMessage(save.error)}</Text>}
        <Pressable
          disabled={save.isPending} onPress={handleSave}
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
        onRequestClose={() => { if (!save.isPending) { save.reset(); setArchiveModalOpen(false); } }}
      >
        <View className="flex-1 bg-[#0f172a]/50 items-center justify-center px-5 pb-[48px]">
          <View className="bg-white rounded-[16px] p-6 w-full gap-4">
            <View className="flex-row items-center gap-3">
              <View className="w-[44px] h-[44px] rounded-[12px] bg-[#dbeafe] items-center justify-center">
                <Image source={require('@/assets/figma/class-archive.svg')} style={{ width: 24, height: 24 }} />
              </View>
              <Text className="flex-1 text-[18px] leading-[24px] font-bold text-[#0f172a]">
                Lưu trữ lớp học?
              </Text>
            </View>

            <Text className="font-sans text-[14px] text-[#475569] leading-[20px]">
              {displayName} sẽ chuyển sang Lớp đã lưu trữ. Bài giảng, bài tập, bài nộp và
              điểm vẫn được giữ nguyên. Thao tác này không xóa dữ liệu.
            </Text>

            {save.error && <Text accessibilityRole="alert" className="text-danger">{errorMessage(save.error)}</Text>}
            <View className="flex-row gap-3">
              <Pressable
                disabled={save.isPending} onPress={() => { save.reset(); setArchiveModalOpen(false); }}
                className="flex-1 h-[52px] rounded-[12px] border border-[#2563eb] items-center justify-center"
              >
                <Text className="font-sans text-[14px] text-[#2563eb]">Hủy</Text>
              </Pressable>
              <Pressable
                disabled={save.isPending} onPress={handleConfirmArchive}
                className="flex-1 h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
              >
                <Text className="text-[14px] font-semibold text-white">Lưu trữ lớp</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
