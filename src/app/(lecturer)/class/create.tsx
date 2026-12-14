import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

/**
 * F053 — Tạo lớp học (Mặc định · Lỗi dữ liệu)
 */
export default function CreateClassScreen() {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('UX/UI Design');
  const [semester, setSemester] = useState('HK1 · 2026–2027');
  const [room, setRoom] = useState('Phòng A201');
  const [requireApproval, setRequireApproval] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createClass = useMockDbStore((s) => s.createClass);
  const showPreset = useToastStore((s) => s.showPreset);

  const handleCreate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Vui lòng nhập tên lớp học.';
    if (!subject.trim()) next.subject = 'Vui lòng nhập tên học phần / môn học.';
    setErrors(next);

    if (Object.keys(next).length > 0) {
      showPreset('required');
      return;
    }

    const created = createClass({
      name: name.trim(),
      subject: subject.trim(),
      semester: semester.trim(),
      room: room.trim(),
    });

    router.replace({
      pathname: ROUTES.LECTURER_CLASS.CREATE_SUCCESS,
      params: { id: created.id, code: created.code, name: created.name },
    });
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
        <Text className="text-[16px] font-bold text-ink-primary">Tạo lớp học mới</Text>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1 px-5 pt-2"
          contentContainerStyle={{ paddingBottom: 28, gap: 16 }}
          keyboardShouldPersistTaps="handled">
          <View className="gap-1">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              Thông tin lớp học
            </Text>
            <Text className="text-[14px] text-ink-secondary">
              Hệ thống sẽ tự động tạo mã mời 6 ký tự và mã QR cho lớp của bạn.
            </Text>
          </View>

          <TextField
            label="Tên lớp học"
            required
            value={name}
            onChangeText={(v) => {
              setName(v);
              if (errors.name) setErrors((e) => ({ ...e, name: '' }));
            }}
            placeholder="Ví dụ: MAT101.01 – Toán cao cấp"
            errorText={errors.name || undefined}
          />

          <TextField
            label="Học phần / Bộ môn"
            required
            value={subject}
            onChangeText={(v) => {
              setSubject(v);
              if (errors.subject) setErrors((e) => ({ ...e, subject: '' }));
            }}
            placeholder="Ví dụ: Toán ứng dụng"
            errorText={errors.subject || undefined}
          />

          <View className="flex-row gap-3">
            <View className="flex-1">
              <TextField label="Học kỳ" value={semester} onChangeText={setSemester} />
            </View>
            <View className="flex-1">
              <TextField label="Phòng học" value={room} onChangeText={setRoom} />
            </View>
          </View>

          <View className="flex-row items-center justify-between rounded-[16px] bg-surface p-4">
            <View className="flex-1 pr-3">
              <Text className="text-[14px] font-bold text-ink-primary">
                Yêu cầu duyệt sinh viên vào lớp
              </Text>
              <Text className="mt-0.5 text-[12px] text-ink-secondary">
                Sinh viên nhập mã sẽ nằm ở danh sách chờ duyệt trước khi vào lớp.
              </Text>
            </View>
            <Switch value={requireApproval} onValueChange={setRequireApproval} />
          </View>
        </ScrollView>

        <View className="px-5 pb-4 pt-2">
          <Button label="Tạo lớp học" onPress={handleCreate} />
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
