import { useMutation } from '@tanstack/react-query';
import { apiClient, HttpClientError } from '@/services/api/client';
import { errorMessage } from '@/services/api/query';
import { useWrite } from '@/services/api/resources';
import type { ApiResponse } from '@/types';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ClassHeader, ClassPerson } from '@/features/classes/components/StudentBoard';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

type JoinResultState = 'idle' | 'invalid' | 'pending' | 'rejected' | 'joined';

/**
 * F015 & F015-R — Tham gia lớp bằng mã (Xem trước · Mã sai · Chờ duyệt · Bị từ chối · Đã tham gia)
 */
type Preview = {
  name: string;
  semester: string;
  lecturerName: string;
  studentCount: number;
  enrollmentStatus: string;
  autoJoin?: boolean;
  id?: string;
};

export default function JoinClassScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  return <JoinForm key={params.code ?? ''} initialCode={params.code ?? ''} />;
}

function JoinForm({ initialCode }: { initialCode: string }) {
  const demo = APP_CONFIG.useMockApi;
  const [code, setCode] = useState(initialCode || (demo ? 'AI2026' : ''));
  const [demoResult, setResultState] = useState<JoinResultState>('idle');
  const classes = useMockDbStore((s) => s.classes);
  const joinClassByCode = useMockDbStore((s) => s.joinClassByCode);
  const showToast = useToastStore((s) => s.show);
  const join = useWrite<{ classId: string; status: string }>('/classes/join');
  const preview = useMutation({
    mutationFn: async (code: string) =>
      (await apiClient.post<ApiResponse<{
        name: string;
        semester: string;
        lecturer: { fullName: string };
        _count: { enrollments: number };
        status: string | null;
        classId: string | null;
        autoJoin: boolean;
      }>>('/classes/join-preview', { code })).data,
  });
  const lookup = preview.mutate;
  const normalized = code.trim().toUpperCase();
  const validCode = /^[A-Z0-9]{6,12}$/.test(normalized);
  useEffect(() => {
    if (demo || !validCode) return;
    const timer = setTimeout(() => lookup(normalized), 400);
    return () => clearTimeout(timer);
  }, [demo, lookup, normalized, validCode]);
  const serverPreview = preview.variables === normalized ? preview.data : undefined;
  const previewClass: Preview | undefined = demo
    ? classes.find((c) => c.code.toUpperCase() === normalized)
    : serverPreview && {
        name: serverPreview.name,
        semester: serverPreview.semester,
        lecturerName: serverPreview.lecturer.fullName,
        studentCount: serverPreview._count.enrollments,
        enrollmentStatus: serverPreview.status === 'active' ? 'joined' : (serverPreview.status ?? ''),
        autoJoin: serverPreview.autoJoin,
        id: serverPreview.classId ?? undefined,
      };
  const invalid = (e: unknown) => e instanceof HttpClientError && e.status === 404;
  const status = join.data?.status ?? serverPreview?.status;
  const resultState = demo ? demoResult : status === 'active' ? 'joined'
    : status === 'pending' ? 'pending' : status === 'rejected' ? 'rejected'
    : invalid(join.error) || (preview.variables === normalized && invalid(preview.error)) ? 'invalid'
    : 'idle';
  const classId = demo ? previewClass?.id : join.data?.classId ?? previewClass?.id;

  const handleConfirmJoin = () => {
    if (!demo) {
      join.mutate({ code: normalized });
      return;
    }
    if (normalized === 'WAIT01') return setResultState('pending');
    if (normalized === 'REJ000') return setResultState('rejected');
    const res = joinClassByCode(normalized);
    if (res.status === 'not_found') return setResultState('invalid');
    setResultState('joined');
    showToast(`Đã tham gia lớp ${res.cls?.name ?? normalized}`, 'success');
  };

  const pending = resultState === 'pending';
  const joined = resultState === 'joined';
  const rejected = resultState === 'rejected';
  const resetCode = () => {
    join.reset();
    preview.reset();
    setCode('');
    setResultState('idle');
  };
  const retryPreview = () => lookup(normalized);
  const approved = previewClass?.autoJoin || previewClass?.enrollmentStatus === 'invited';

  return (
    <ScreenContainer bottomSafeArea style={Platform.OS === 'web' && !rejected ? { paddingBottom: 28 } : undefined}>
      <ClassHeader title="Tham gia lớp" options={rejected ? undefined : () => router.push(ROUTES.STUDENT_CLASS.JOIN_QR)} />
      <ScrollView
        className="flex-1 px-[20px] pt-[16px]"
        contentContainerStyle={{ paddingBottom: 44, gap: 20 }}
        keyboardShouldPersistTaps="handled">
        <Text className={rejected ? "text-[24px] font-bold leading-[30px] tracking-[-0.6px] text-ink-primary" : "text-[26px] font-semibold leading-[38px] text-ink-primary"}>
          {rejected ? 'Yêu cầu chưa được chấp nhận' : 'Vào lớp, bắt đầu học.'}
        </Text>
        <Text className="text-[14px] leading-[20px] text-ink-secondary">
          {rejected ? 'Bạn chưa thể truy cập nội dung lớp học này.' : 'Nhập mã 6 ký tự mà giảng viên đã chia sẻ.'}
        </Text>
        {!rejected && <>
          <TextField
            label="Mã lớp"
            value={code}
            editable={!join.isPending}
            onChangeText={(v) => {
              join.reset();
              setCode(v.toUpperCase());
              setResultState('idle');
            }}
            autoCapitalize="characters"
            maxLength={demo ? 6 : 12}
            placeholder="Ví dụ: AI2026"
            containerClassName="min-h-[95px]"
            leftIcon={<Image source={require('@/assets/figma/icon-user-blue.svg')} style={{ width: 20, height: 20 }} />}
            helperText={code.length > 6 ? 'Mã gồm chữ cái hoặc chữ số.' : 'Mã gồm 6 chữ cái hoặc chữ số.'}
            errorText={resultState === 'invalid' ? 'Mã lớp không đúng. Vui lòng kiểm tra lại.' : undefined}
          />

          {demo && <View className="flex-row flex-wrap gap-2">
            {['AI2026', 'WAIT01', 'REJ000', 'WRONG1'].map((sample) => (
              <Pressable
                key={sample}
                onPress={() => {
                  setCode(sample);
                  setResultState('idle');
                }}
                className="rounded-full border border-border bg-surface px-3 py-1">
                <Text className="text-[12px] font-semibold text-ink-secondary">{sample}</Text>
              </Pressable>
            ))}
          </View>}

          <Button label="Quét mã QR" variant="outline" textClassName="font-normal"
            onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN_QR)} />
        </>}
        {!demo && preview.variables === normalized && preview.isPending && <ActivityIndicator />}
        {!demo && preview.variables === normalized && preview.error && !invalid(preview.error) && (
          <Button variant="soft" label="Không thể xem trước · Thử lại" onPress={retryPreview} />
        )}
        {previewClass && resultState !== 'invalid' && <>
          {!rejected && <Text className="text-[18px] leading-[26px] font-semibold text-ink-primary">Xem trước lớp học</Text>}
          <View className="gap-[12px] rounded-[20px] bg-surface p-[16px]">
            <Image source={require('@/assets/figma/class-cover-1.png')}
              style={{ width: '100%', height: 148, borderRadius: 20 }} contentFit="cover" />
            <Text className="text-[18px] leading-[22px] font-semibold text-ink-primary">{previewClass.name}</Text>
            <View className="flex-row items-center gap-[12px]">
              {!rejected && <ClassPerson />}
              <View className={rejected ? 'flex-1 gap-3' : 'flex-1 gap-[4px]'}>
                <Text className={rejected ? 'text-[14px] leading-[20px] text-ink-secondary' : 'text-[14px] leading-[20px] font-semibold text-ink-primary'}>GV {previewClass.lecturerName}</Text>
                <Text className="text-[12px] leading-[17px] text-ink-secondary">
                  {previewClass.studentCount} sinh viên · {previewClass.semester}
                  {rejected && '\nMã lớp: ' + normalized}
                </Text>
              </View>
              {!rejected && <Text className="text-primary">›</Text>}
            </View>
            <Badge className="py-[6px]" textClassName={rejected ? "leading-[17px]" : "leading-[13px]"}
              label={rejected ? 'Yêu cầu bị từ chối' : joined ? 'Bạn đã tham gia lớp này'
                : pending ? 'Đang chờ giảng viên duyệt' : approved ? 'Lớp mở tham gia ngay' : 'Lớp yêu cầu giảng viên phê duyệt'}
              tone={rejected ? 'danger' : joined ? 'success' : pending ? 'warning' : 'primary'} />
          </View>
        </>}
        {pending ? (
          <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
            <Text className="text-[14px] font-semibold text-ink-primary">Yêu cầu đã được gửi</Text>
            <Text className="text-[14px] leading-[20px] text-ink-secondary">Bạn sẽ nhận thông báo khi giảng viên phê duyệt.</Text>
            <Button label="Về lớp của tôi" onPress={() => router.replace(ROUTES.STUDENT_TABS.CLASSES)} />
          </View>
        ) : rejected ? <>
          <View className="gap-1 rounded-[12px] bg-primary-soft p-[14px]">
            <Text className="text-[14px] leading-5 font-semibold text-ink-primary">Bạn có thể làm gì?</Text>
            <Text className="text-[12px] leading-[17px] text-ink-secondary">Liên hệ GV {previewClass?.lecturerName ?? 'giảng viên'} để được hướng dẫn tham gia lớp, hoặc kiểm tra và thử một mã lớp khác.</Text>
          </View>
        </> : resultState === 'invalid' ? <>
          <View className="gap-[12px] rounded-[20px] bg-surface p-[16px]">
            <Text className="text-[14px] font-semibold leading-[20px] text-ink-primary">Không tìm thấy lớp</Text>
            <Text className="text-[14px] leading-[20px] text-ink-secondary">Kiểm tra mã với giảng viên hoặc quét lại mã QR.</Text>
          </View>
          <Button label="Kiểm tra lại mã" onPress={resetCode} />
        </> : joined ? <>
          <Text className="text-[14px] text-ink-secondary">Không cần gửi lại yêu cầu. Bạn có thể vào lớp ngay.</Text>
          <Button label="Vào lớp học ngay" disabled={!classId} onPress={() => {
            if (classId) router.replace({ pathname: ROUTES.STUDENT_CLASS.DETAIL, params: { id: classId } });
          }} />
        </> : <>
          {previewClass && <Text className="text-[12px] leading-[17px] text-ink-secondary">
            {approved ? 'Xác nhận để tham gia lớp học này.' : 'Xác nhận để gửi yêu cầu tham gia lớp học này.'}
          </Text>}
          <Button label="Xác nhận tham gia" loading={join.isPending} disabled={!validCode || (!demo && !previewClass)} onPress={handleConfirmJoin} />
        </>}
        {join.error && !invalid(join.error) && (
          <Text accessibilityRole="alert" className="text-danger">{errorMessage(join.error)}</Text>
        )}
      </ScrollView>
      {rejected && <View style={{ paddingBottom: Platform.OS === 'web' ? 44 : 16 }} className="gap-[10px] px-5 pt-4">
        <Button label="Thử mã lớp khác" onPress={resetCode} />
        <Button label="Về lớp của tôi" variant="outline" onPress={() => router.replace(ROUTES.STUDENT_TABS.CLASSES)} />
      </View>}
    </ScreenContainer>
  );
}
