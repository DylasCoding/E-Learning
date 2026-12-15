import { useProfilePhoto } from '@/features/profile/useProfilePhoto';
import { useQuery } from '@tanstack/react-query';
import { APP_CONFIG } from '@/constants/config';
import { apiClient } from '@/services/api';
import { errorMessage } from '@/services/api/query';
import type { ApiResponse } from '@/types';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Avatar, Button, ConfirmModal, TextField } from '@/components/ui';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F095 (Chỉnh sửa hồ sơ · Mặc định & Đã thay đổi) + F106 (Xác nhận chưa lưu hồ sơ)
 */
export default function EditProfileScreen() {
  const { photo } = useProfilePhoto();
  const user = useAuthStore((s) => s.user);
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const schools = useQuery({
    queryKey: ['schools'],
    enabled: !APP_CONFIG.useMockApi && !!user,
    queryFn: async () =>
      (await apiClient.get<ApiResponse<{ name: string; id: string }[]>>('/schools')).data,
  });
  const [saving, setSaving] = useState(false);
  const initialName = user?.fullName ?? '';
  const initialSchool = user?.school ?? user?.schoolRequest ?? '';
  const initialPhone = user?.phone ?? '';

  const [fullName, setFullName] = useState(initialName);
  const [school, setSchool] = useState(initialSchool);
  const [department, setDepartment] = useState(user?.department ?? '');
  const [code, setCode] = useState(user?.studentCode ?? '');
  const [phone, setPhone] = useState(initialPhone);
  const [unsavedModalOpen, setUnsavedModalOpen] = useState(false);

  const isDirty =
    department.trim() !== (user?.department ?? '') ||
    code.trim() !== (user?.studentCode ?? '') ||
    fullName.trim() !== initialName ||
    school.trim() !== initialSchool ||
    phone.trim() !== initialPhone;

  const handleBack = () => {
    if (isDirty) {
      setUnsavedModalOpen(true);
    } else if (router.canGoBack()) {
      router.back();
    } else router.replace('/');
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      showPreset('required');
      return;
    }
    const chosen = schools.data?.find((s) => s.name === school.trim());
    setSaving(true);
    try {
      await updateCurrentUser({
        fullName: fullName.trim(),
        ...(APP_CONFIG.useMockApi
          ? { school: school.trim() }
          : chosen
            ? { schoolId: chosen.id }
            : school.trim() === initialSchool
              ? {}
              : { schoolRequest: school.trim() || undefined }),
        phone: phone.trim(),
        department: department.trim(),
        studentCode: code.trim(),
      });
    } catch (e) {
      showToast(errorMessage(e), 'error');
      return;
    } finally {
      setSaving(false);
    }
    showToast('Đã lưu thay đổi hồ sơ', 'success');
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Chỉnh sửa hồ sơ"
        subtitle={isDirty ? 'Có thay đổi chưa lưu' : undefined}
        onBack={handleBack}
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1 px-5 pt-5"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        >
          <View className="flex-1 justify-between gap-6">
            <View className="gap-5">
              <View className="items-center gap-2">
                <Avatar uri={photo.data ?? undefined} name={fullName || 'NH'} size="xl" />
                <Text className="text-[12px] text-ink-secondary">{user?.email}</Text>
              </View>

              <View className="gap-3.5">
                <TextField label="Họ và tên" required value={fullName} onChangeText={setFullName} />
                {!APP_CONFIG.useMockApi && (
                  <>
                    <TextField label="Khoa" value={department} onChangeText={setDepartment} />
                    {user?.role === 'student' && (
                      <TextField label="Mã sinh viên" value={code} onChangeText={setCode} />
                    )}
                  </>
                )}
                <TextField label="Trường học" value={school} onChangeText={setSchool} />
                {!APP_CONFIG.useMockApi && (
                  <Text>Tên ngoài danh sách sẽ được gửi để xét duyệt.</Text>
                )}
                {schools.isError && (
                  <Button label="Tải lại danh sách trường" onPress={() => void schools.refetch()} />
                )}
                {schools.data
                  ?.filter((s) => s.name.toLowerCase().includes(school.toLowerCase()))
                  .map((s) => (
                    <Button
                      variant="soft"
                      key={s.id}
                      label={s.name}
                      onPress={() => setSchool(s.name)}
                    />
                  ))}
                <TextField
                  label="Số điện thoại"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <Button
              label="Lưu thay đổi"
              loading={saving}
              disabled={!isDirty || (!APP_CONFIG.useMockApi && !!initialSchool && !school.trim())}
              onPress={() => void handleSave()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* F106 — Xác nhận chưa lưu hồ sơ */}
      <ConfirmModal
        visible={unsavedModalOpen}
        title="Bỏ thay đổi chưa lưu?"
        description="Bạn có thay đổi trong hồ sơ chưa được lưu. Nếu rời khỏi màn hình này, các chỉnh sửa sẽ bị mất."
        confirmLabel="Rời đi"
        cancelLabel="Tiếp tục sửa"
        confirmVariant="danger"
        onConfirm={() => {
          setUnsavedModalOpen(false);
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
        onCancel={() => setUnsavedModalOpen(false)}
      />
    </ScreenContainer>
  );
}
