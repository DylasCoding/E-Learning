import { useProfilePhoto } from '@/features/profile/useProfilePhoto';
import { useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import type { AuthUser } from '@/features/auth/types';
import { APP_CONFIG } from '@/constants/config';
import { Redirect, router } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronDown, ShieldAlert } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Avatar, BottomSheet, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth';
import { useAuthStore, useToastStore } from '@/store';

const YEARS = ['Năm 1', 'Năm 2', 'Năm 3', 'Năm 4'] as const;

/**
 * F011 (Hồ sơ sinh viên) & F012 (Hồ sơ giảng viên) — Thiết lập · 3 / 5 khớp Figma node 759:26216
 */
export default function ProfileSetupScreen() {
  const demo = APP_CONFIG.useMockApi;
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const draft = useAuthStore((s) => s.onboardingDraft);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = (demo ? draft.role : user?.role) === 'lecturer';
  const profile = useWrite<AuthUser>(
    '/users/me',
    (saved) => {
      useAuthStore.setState({ user: saved });
      router.push(ROUTES.AUTH.PERMISSIONS);
    },
    'patch',
  );

  const [fullName, setFullName] = useState(
    draft.fullName ||
      user?.fullName ||
      (demo ? (isLecturer ? 'ThS. Trần Quốc Bảo' : 'Nguyễn Minh Anh') : ''),
  );
  const [dob, setDob] = useState(
    demo
      ? '15 / 08 / 2005'
      : (user?.birthDate?.slice(0, 10).split('-').reverse().join(' / ') ?? ''),
  );
  const [yearIdx, setYearIdx] = useState(demo ? 3 : (user?.academicYear ?? 0) - 1);
  const [className, setClassName] = useState(
    draft.department ||
      user?.department ||
      (demo ? (isLecturer ? 'Khoa Khoa học Máy tính' : 'UX/UI · 23ITB') : ''),
  );
  const [optionalCode, setOptionalCode] = useState(demo ? 'UX23UI' : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [avatarSheetOpen, setAvatarSheetOpen] = useState(false);
  const [photoDenied, setPhotoDenied] = useState(false);

  const { photo, upload } = useProfilePhoto();
  function pickPhoto(camera: boolean) {
    setAvatarSheetOpen(false);
    setPhotoDenied(false);
    if (demo) return showToast('Đã cập nhật ảnh đại diện (demo)', 'success');
    upload.mutate(camera, {
      onSuccess: (status) => {
        if (status === 'denied') setPhotoDenied(true);
      },
      onError: () =>
        showToast('Không tải được ảnh. Chọn ảnh JPG hoặc PNG tối đa 2 MB và thử lại.', 'error'),
    });
  }
  const userIcon = (
    <Image
      source={require('@/assets/figma/icon-user-blue.svg')}
      style={{ width: 18, height: 18 }}
      contentFit="contain"
    />
  );

  if (!demo && !hydrated) return null;
  if (!demo && !user) return <Redirect href={ROUTES.AUTH.LOGIN} />;
  if (!demo && !draft.school) return <Redirect href={ROUTES.AUTH.SCHOOL} />;

  const handleSave = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Vui lòng nhập họ và tên.';
    if (demo && !className.trim())
      next.className = isLecturer ? 'Vui lòng nhập khoa / bộ môn.' : 'Vui lòng nhập lớp.';

    const date = dob.replace(/\s/g, '').split('/').reverse().join('-');
    if (
      !isLecturer &&
      dob.trim() &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        date > new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10))
    )
      next.date = 'Nhập ngày sinh hợp lệ theo ngày / tháng / năm.';
    if (!isLecturer && optionalCode.trim() && !/^[A-Z0-9]{6,12}$/.test(optionalCode.trim()))
      next.code = 'Mã lớp gồm 6–12 chữ cái hoặc chữ số.';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      showPreset('required');
      return;
    }

    if (useToastStore.getState().toast?.tone === 'warning') useToastStore.getState().hide();
    if (!demo) {
      profile.mutate({
        fullName: fullName.trim(),
        department: className.trim() || undefined,
        ...(!isLecturer
          ? {
              birthDate: date || null,
              academicYear: yearIdx < 0 ? null : yearIdx + 1,
              classCode: optionalCode.trim() || undefined,
            }
          : {}),
        schoolId: draft.schoolId,
        schoolRequest: draft.schoolId ? undefined : draft.school.trim(),
        schoolCity: draft.schoolId ? undefined : draft.schoolCity || undefined,
        schoolLevel: draft.schoolId ? undefined : draft.schoolLevel || undefined,
      });
      return;
    }

    updateOnboardingDraft({
      fullName: fullName.trim(),
      department: className.trim(),
      studentCode: optionalCode.trim(),
    });
    router.push(ROUTES.AUTH.PERMISSIONS);
  };

  return (
    <ScreenContainer className="bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          className="px-5"
        >
          <View className="flex-1 justify-between pb-11 pt-2">
            <View className="gap-4">
              <SetupStepHeader step={3} totalSteps={5} />

              {/* Horizontal Avatar Card + Title matching Figma F011 */}
              <View className="flex-row items-center gap-4">
                <Pressable
                  disabled={upload.isPending}
                  onPress={() => setAvatarSheetOpen(true)}
                  className="w-24 items-center gap-2 rounded-[16px] border border-border bg-surface px-4 py-[15px] active:bg-slate-50"
                >
                  <Avatar uri={photo.data ?? undefined} name={fullName || 'NH'} size="profile" />
                  <Text className="text-[12px] font-semibold text-ink-primary">
                    {upload.isPending ? 'Đang tải' : 'Đổi ảnh'}
                  </Text>
                </Pressable>

                <View className="flex-1 gap-1.5">
                  <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.5px] text-ink-primary">
                    {isLecturer ? 'Hồ sơ giảng viên' : 'Hồ sơ sinh viên'}
                  </Text>
                  <Text className="text-[14px] text-ink-secondary">
                    {isLecturer ? 'Để sinh viên nhận ra bạn.' : 'Để giảng viên nhận ra bạn.'}
                  </Text>
                </View>
              </View>

              {photoDenied ? (
                <View className="flex-row items-start gap-2.5 rounded-[12px] border border-warning/30 bg-warning-soft p-3.5">
                  <ShieldAlert size={18} color={NetHocColors.warning} />
                  <View className="flex-1 gap-0.5">
                    <Text className="text-[13px] font-semibold text-warning">
                      Chưa cấp quyền truy cập ảnh
                    </Text>
                    <Text className="text-[12px] text-ink-secondary">
                      Bạn có thể dùng ảnh mặc định và cập nhật sau trong Cài đặt.
                    </Text>
                  </View>
                </View>
              ) : null}

              <View className="gap-3">
                <TextField
                  label="Họ và tên"
                  value={fullName}
                  onChangeText={(v) => {
                    setFullName(v);
                    if (errors.fullName) setErrors((e) => ({ ...e, fullName: '' }));
                  }}
                  leftIcon={userIcon}
                  errorText={errors.fullName || undefined}
                />

                {!isLecturer ? (
                  <TextField
                    label="Ngày sinh"
                    value={dob}
                    placeholder="DD / MM / YYYY"
                    maxLength={14}
                    onChangeText={(v) => {
                      setDob(v);
                      setErrors((e) => ({ ...e, date: '' }));
                    }}
                    errorText={errors.date}
                    leftIcon={userIcon}
                  />
                ) : null}

                <View className="gap-1.5">
                  <Text className="text-[13px] font-semibold text-ink-primary">Trường đại học</Text>
                  <Pressable
                    onPress={() => router.back()}
                    className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-3.5"
                  >
                    <Text className="flex-1 text-[14px] text-ink-primary" numberOfLines={1}>
                      {draft.school || 'Đại học Việt – Hàn · Đà Nẵng'}
                    </Text>
                    <ChevronDown size={16} color={NetHocColors.primary} />
                  </Pressable>
                </View>

                {isLecturer ? (
                  <TextField
                    label="Khoa / Bộ môn"
                    value={className}
                    onChangeText={setClassName}
                    leftIcon={userIcon}
                    errorText={errors.className || undefined}
                  />
                ) : (
                  <>
                    <View className="flex-row gap-3">
                      <View className="flex-1 gap-1.5">
                        <Text className="text-[13px] font-semibold text-ink-primary">Năm học</Text>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Năm học"
                          onPress={() => setYearIdx((i) => (i + 1) % YEARS.length)}
                          className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-3.5"
                        >
                          <Text className="text-[14px] text-ink-primary">
                            {YEARS[yearIdx] ?? 'Chọn năm'}
                          </Text>
                          <ChevronDown size={16} color={NetHocColors.primary} />
                        </Pressable>
                      </View>

                      <View className="flex-1">
                        <TextField
                          label="Lớp"
                          value={className}
                          onChangeText={setClassName}
                          leftIcon={userIcon}
                          errorText={errors.className || undefined}
                        />
                      </View>
                    </View>

                    <TextField
                      label="Mã lớp (không bắt buộc)"
                      errorText={errors.code}
                      value={optionalCode}
                      onChangeText={(v) => {
                        setOptionalCode(v.toUpperCase());
                        setErrors((e) => ({ ...e, code: '' }));
                      }}
                      autoCapitalize="characters"
                      maxLength={demo ? 6 : 12}
                      leftIcon={userIcon}
                      helperText="6 ký tự do giảng viên cung cấp. Có thể thêm sau."
                    />
                  </>
                )}
              </View>
            </View>

            <View className="pt-6">
              {profile.error && (
                <Text accessibilityRole="alert" className="pb-2 text-danger">
                  {errorMessage(profile.error)}
                </Text>
              )}
              <Button
                label="Lưu"
                disabled={upload.isPending}
                loading={profile.isPending}
                onPress={handleSave}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheet
        visible={avatarSheetOpen}
        showHandle={false}
        onClose={() => setAvatarSheetOpen(false)}
      >
        <View className="gap-5">
          <Text className="text-[20px] font-bold text-ink-primary">Thêm ảnh đại diện</Text>
          <View className="w-24 items-center gap-2 self-center rounded-[16px] border border-border py-3.5">
            <Avatar name={fullName || 'NH'} size="profile" />
            <Text className="text-[12px] text-ink-primary">Ảnh mặc định</Text>
          </View>
          <Text className="text-[14px] leading-[21px] text-ink-secondary">
            Ảnh đại diện không bắt buộc. Chọn nguồn ảnh hoặc giữ ảnh mặc định.
          </Text>
          <Button label="Chụp ảnh bằng máy ảnh" onPress={() => pickPhoto(true)} />
          <Button label="Chọn từ thư viện" variant="outline" onPress={() => pickPhoto(false)} />
          <Button
            label={photo.data ? 'Giữ ảnh hiện tại' : 'Giữ ảnh mặc định'}
            variant="ghost"
            size="md"
            onPress={() => setAvatarSheetOpen(false)}
          />
          {demo && (
            <Button
              label="Mô phỏng từ chối quyền ảnh"
              variant="ghost"
              size="sm"
              onPress={() => {
                setAvatarSheetOpen(false);
                setPhotoDenied(true);
              }}
            />
          )}
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
