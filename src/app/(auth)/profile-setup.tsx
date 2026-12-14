import { router } from 'expo-router';
import { Camera, Image as ImageIcon, ShieldAlert } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Avatar, BottomSheet, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth/components/SetupStepHeader';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F011 (Hồ sơ sinh viên) & F012 (Hồ sơ giảng viên) — Thiết lập · 3 / 5
 */
export default function ProfileSetupScreen() {
  const draft = useAuthStore((s) => s.onboardingDraft);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = draft.role === 'lecturer';

  const [fullName, setFullName] = useState(
    draft.fullName || (isLecturer ? 'ThS. Trần Quốc Bảo' : 'Nguyễn Minh Anh')
  );
  const [studentCode, setStudentCode] = useState(draft.studentCode || '23ITB042');
  const [department, setDepartment] = useState(
    draft.department || (isLecturer ? 'Khoa Khoa học Máy tính' : 'Công nghệ Thông tin')
  );
  const [phone, setPhone] = useState(draft.phone || '0905 123 456');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [avatarSheetOpen, setAvatarSheetOpen] = useState(false);
  const [photoDenied, setPhotoDenied] = useState(false);

  const handleSave = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Vui lòng nhập họ và tên.';
    if (!isLecturer && !studentCode.trim()) next.studentCode = 'Vui lòng nhập mã sinh viên.';
    if (isLecturer && !department.trim()) next.department = 'Vui lòng nhập khoa / bộ môn.';

    setErrors(next);
    if (Object.keys(next).length > 0) {
      showPreset('required');
      return;
    }

    updateOnboardingDraft({
      fullName: fullName.trim(),
      studentCode: studentCode.trim(),
      department: department.trim(),
      phone: phone.trim(),
    });
    router.push(ROUTES.AUTH.PERMISSIONS);
  };

  return (
    <ScreenContainer className="bg-background">
      <SetupStepHeader step={3} totalSteps={5} />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          className="px-5">
          <View className="flex-1 justify-between pb-5 pt-4">
            <View className="gap-5">
              <View className="gap-1.5">
                <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
                  {isLecturer ? 'Hồ sơ giảng viên' : 'Hồ sơ sinh viên'}
                </Text>
                <Text className="text-[14px] text-ink-secondary">
                  {isLecturer
                    ? 'Để sinh viên và đồng nghiệp nhận ra bạn.'
                    : 'Để giảng viên nhận ra bạn.'}
                </Text>
              </View>

              <View className="items-center gap-2.5 py-2">
                <Avatar name={fullName || 'NH'} size="xl" />
                <Pressable
                  onPress={() => setAvatarSheetOpen(true)}
                  className="rounded-full bg-primary-soft px-4 py-1.5 active:bg-blue-200">
                  <Text className="text-[13px] font-semibold text-primary">Đổi ảnh</Text>
                </Pressable>
              </View>

              {photoDenied ? (
                <View className="flex-row items-start gap-2.5 rounded-[12px] border border-warning/30 bg-warning-soft p-3.5">
                  <ShieldAlert size={18} color={NetHocColors.warning} />
                  <View className="flex-1 gap-1">
                    <Text className="text-[13px] font-semibold text-warning">
                      Chưa cấp quyền truy cập ảnh
                    </Text>
                    <Text className="text-[12px] text-ink-secondary">
                      Bạn vẫn có thể tiếp tục với ảnh chữ cái mặc định và cập nhật sau trong Cài
                      đặt.
                    </Text>
                  </View>
                </View>
              ) : null}

              <View className="gap-3.5">
                <TextField
                  label="Họ và tên"
                  required
                  value={fullName}
                  onChangeText={(v) => {
                    setFullName(v);
                    if (errors.fullName) setErrors((e) => ({ ...e, fullName: '' }));
                  }}
                  placeholder="Nguyễn Minh Anh"
                  errorText={errors.fullName || undefined}
                />

                {!isLecturer ? (
                  <TextField
                    label="Mã số sinh viên"
                    required
                    value={studentCode}
                    onChangeText={(v) => {
                      setStudentCode(v);
                      if (errors.studentCode) setErrors((e) => ({ ...e, studentCode: '' }));
                    }}
                    placeholder="23ITB042"
                    autoCapitalize="characters"
                    errorText={errors.studentCode || undefined}
                  />
                ) : null}

                <TextField
                  label={isLecturer ? 'Khoa / Bộ môn' : 'Chuyên ngành'}
                  required={isLecturer}
                  value={department}
                  onChangeText={(v) => {
                    setDepartment(v);
                    if (errors.department) setErrors((e) => ({ ...e, department: '' }));
                  }}
                  placeholder={isLecturer ? 'Khoa Khoa học Máy tính' : 'Công nghệ Thông tin'}
                  errorText={errors.department || undefined}
                />

                <TextField
                  label="Số điện thoại (tùy chọn)"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="0905 123 456"
                />
              </View>
            </View>

            <View className="pt-6">
              <Button label="Lưu" onPress={handleSave} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheet
        visible={avatarSheetOpen}
        title="Chọn nguồn ảnh đại diện"
        subtitle="Ảnh đại diện giúp lớp học dễ nhận diện bạn hơn."
        onClose={() => setAvatarSheetOpen(false)}>
        <View className="gap-2.5">
          <Button
            label="Chụp ảnh mới"
            variant="secondary"
            size="md"
            leftIcon={<Camera size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setAvatarSheetOpen(false);
              setPhotoDenied(false);
              showToast('Đã cập nhật ảnh đại diện từ máy ảnh (demo)', 'success');
            }}
          />
          <Button
            label="Chọn từ thư viện ảnh"
            variant="secondary"
            size="md"
            leftIcon={<ImageIcon size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setAvatarSheetOpen(false);
              setPhotoDenied(false);
              showToast('Đã cập nhật ảnh đại diện từ thư viện (demo)', 'success');
            }}
          />
          <Button
            label="Mô phỏng từ chối quyền ảnh"
            variant="ghost"
            size="sm"
            onPress={() => {
              setAvatarSheetOpen(false);
              setPhotoDenied(true);
            }}
          />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
