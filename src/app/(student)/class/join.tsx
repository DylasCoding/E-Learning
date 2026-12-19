import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertCircle, CheckCircle2, Clock, QrCode, Users, XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card, TextField } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { HttpClientError } from '@/services/api';
import { useToastStore } from '@/store';

type JoinResultState = 'idle' | 'invalid' | 'pending' | 'rejected' | 'joined';

/**
 * F015 & F015-R — Tham gia lớp bằng mã (Xem trước · Mã sai · Chờ duyệt · Bị từ chối · Đã tham gia)
 */
export default function JoinClassScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(params.code ?? (APP_CONFIG.useMockApi ? 'AI2026' : ''));
  const [resultState, setResultState] = useState<JoinResultState>('idle');

  const classes = useMockDbStore((s) => s.classes);
  const joinClassByCode = useMockDbStore((s) => s.joinClassByCode);
  const showToast = useToastStore((s) => s.show);

  const normalized = code.trim().toUpperCase();
  const previewClass = classes.find((c) => c.code.toUpperCase() === normalized);

  const handleConfirmJoin = async () => {
    if (APP_CONFIG.useMockApi && normalized === 'WAIT01') {
      setResultState('pending');
      return;
    }
    if (APP_CONFIG.useMockApi && normalized === 'REJ000') {
      setResultState('rejected');
      return;
    }

    let res;
    try {
      res = await joinClassByCode(normalized);
    } catch (err) {
      showToast(err instanceof HttpClientError ? err.message : 'Không tham gia được lớp.', 'error');
      return;
    }
    if (res.status === 'not_found') {
      setResultState('invalid');
      return;
    }
    if (res.status === 'pending') {
      setResultState('pending');
      return;
    }

    setResultState('joined');
    showToast(`Đã tham gia lớp ${res.cls?.name ?? normalized}`, 'success');
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Tham gia lớp" />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 18 }}
        keyboardShouldPersistTaps="handled">
        <View className="gap-1.5">
          <Text className="text-[24px] font-bold text-ink-primary">Vào lớp, bắt đầu học.</Text>
          <Text className="text-[14px] text-ink-secondary">
            Nhập mã 6 ký tự mà giảng viên đã chia sẻ.
          </Text>
        </View>

        <View className="gap-3">
          <TextField
            label="Mã lớp"
            value={code}
            onChangeText={(v) => {
              setCode(v.toUpperCase());
              setResultState('idle');
            }}
            autoCapitalize="characters"
            maxLength={6}
            placeholder="Ví dụ: AI2026"
            helperText="Mã gồm 6 chữ cái hoặc chữ số. (Thử: AI2026, WAIT01, REJ000)"
            errorText={
              resultState === 'invalid'
                ? 'Không tìm thấy lớp với mã này. Kiểm tra lại cùng giảng viên.'
                : undefined
            }
          />

          <View className="flex-row flex-wrap gap-2">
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
          </View>

          <Button
            label="Quét mã QR"
            variant="outline"
            size="lg"
            leftIcon={<QrCode size={18} color={NetHocColors.primary} />}
            onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN_QR)}
          />
        </View>

        {/* Preview Card matching Figma F015 with real cover image */}
        {previewClass && resultState === 'idle' ? (
          <View className="gap-2.5">
            <Text className="text-[16px] font-bold text-ink-primary">Xem trước lớp học</Text>
            <Card bordered={false} className="gap-3 rounded-[20px]">
              <Image
                source={require('@/assets/figma/class-cover-1.png')}
                style={{ width: '100%', height: 140, borderRadius: 14 }}
                contentFit="cover"
              />
              <Text className="text-[18px] font-bold text-ink-primary">{previewClass.name}</Text>
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-primary-soft">
                  <Users size={18} color={NetHocColors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-[14px] font-bold text-ink-primary">
                    {previewClass.lecturerName}
                  </Text>
                  <Text className="text-[12px] text-ink-secondary">
                    {previewClass.studentCount} sinh viên · {previewClass.semester}
                  </Text>
                </View>
              </View>
              <Badge
                label={
                  previewClass.enrollmentStatus === 'joined'
                    ? 'Đã tham gia lớp này'
                    : 'Lớp mở tham gia ngay'
                }
                tone="primary"
              />
            </Card>
          </View>
        ) : null}

        {/* State feedback cards matching F015 variants */}
        {resultState === 'pending' ? (
          <Card className="gap-2 border-warning/40 bg-warning-soft/50">
            <View className="flex-row items-center gap-2">
              <Clock size={18} color={NetHocColors.warning} />
              <Text className="text-[15px] font-bold text-warning">Chờ giảng viên duyệt</Text>
            </View>
            <Text className="text-[13px] leading-[19px] text-ink-secondary">
              Yêu cầu tham gia lớp của bạn đã được gửi. Bạn sẽ nhận thông báo ngay khi giảng viên
              phê duyệt.
            </Text>
          </Card>
        ) : null}

        {resultState === 'rejected' ? (
          <Card className="gap-2 border-danger/40 bg-danger-soft/50">
            <View className="flex-row items-center gap-2">
              <XCircle size={18} color={NetHocColors.error} />
              <Text className="text-[15px] font-bold text-danger">Yêu cầu bị từ chối</Text>
            </View>
            <Text className="text-[13px] leading-[19px] text-ink-secondary">
              Giảng viên đã từ chối yêu cầu tham gia lớp mã REJ000. Vui lòng liên hệ giảng viên nếu
              có nhầm lẫn.
            </Text>
          </Card>
        ) : null}

        {resultState === 'invalid' ? (
          <Card className="gap-2 border-danger/40 bg-danger-soft/50">
            <View className="flex-row items-center gap-2">
              <AlertCircle size={18} color={NetHocColors.error} />
              <Text className="text-[15px] font-bold text-danger">Mã lớp không hợp lệ</Text>
            </View>
            <Text className="text-[13px] text-ink-secondary">
              Vui lòng kiểm tra kỹ 6 ký tự (không có khoảng trắng) hoặc dùng tính năng Quét mã QR.
            </Text>
          </Card>
        ) : null}

        {resultState === 'joined' ? (
          <Card className="gap-3 border-success/40 bg-success-soft/50">
            <View className="flex-row items-center gap-2">
              <CheckCircle2 size={20} color={NetHocColors.success} />
              <Text className="text-[16px] font-bold text-success">Đã tham gia lớp thành công!</Text>
            </View>
            <Text className="text-[13px] text-ink-secondary">
              Lớp học đã được thêm vào danh sách Lớp của tôi.
            </Text>
            <Button
              label="Vào lớp học ngay"
              size="md"
              onPress={() =>
                router.replace({
                  pathname: ROUTES.STUDENT_CLASS.DETAIL,
                  params: { id: previewClass?.id ?? 'cls-ai04' },
                })
              }
            />
          </Card>
        ) : (
          <Button
            label="Xác nhận tham gia"
            disabled={normalized.length < 6}
            onPress={() => void handleConfirmJoin()}
          />
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
