import { StudentLeave } from '@/features/grades/StudentLeave';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar, ChevronDown, Clock, Paperclip } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card, ConfirmModal } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

/**
 * F049 (Gửi đơn xin nghỉ · Soạn đơn · Chờ duyệt · Đã duyệt · Từ chối) + F049-C (Xác nhận huỷ)
 * Khớp Figma node 759:25233
 */
export default function LeaveRequestScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <StudentLeave />;
}
function DemoScreen() {
  const [tab, setTab] = useState<'compose' | 'history'>('compose');
  const [classIdx, setClassIdx] = useState(0);
  const [dateLabel, setDateLabel] = useState('19/10/2026 · Thứ Hai');
  const [sessionLabel, setSessionLabel] = useState('18:00–19:30 · 1 buổi');
  const [reason, setReason] = useState(
    'Em có lịch tái khám theo hẹn của bác sĩ. Em sẽ xem lại bài và hoàn thành bài tập sau buổi học.'
  );
  const [hasProof, setHasProof] = useState(false);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const classes = useMockDbStore((s) => s.classes);
  const leaveRequests = useMockDbStore((s) => s.leaveRequests);
  const submitLeaveRequest = useMockDbStore((s) => s.submitLeaveRequest);
  const updateLeaveStatus = useMockDbStore((s) => s.updateLeaveStatus);
  const user = useAuthStore((s) => s.user);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const studentId = user?.role === 'student' ? user.id : 'stu-1';
  const myLeaveRequests = leaveRequests.filter((lv) => lv.studentId === studentId);
  const activeClasses = classes.filter(
    (c) => c.status === 'active' && c.enrollmentStatus === 'joined'
  );
  const selectedClass = activeClasses[classIdx % Math.max(activeClasses.length, 1)] ?? classes[0];

  const handleSubmit = () => {
    if (!reason.trim()) {
      showPreset('required', 'Vui lòng nhập lý do xin nghỉ');
      return;
    }
    submitLeaveRequest({
      classId: selectedClass.id,
      className: selectedClass.name,
      studentId: user?.id ?? 'stu-1',
      studentName: user?.fullName ?? 'Nguyễn Minh Anh',
      sessionDate: dateLabel,
      reason: reason.trim(),
    });
    showToast('Đã gửi đơn xin nghỉ tới giảng viên', 'success');
    setTab('history');
  };

  const statusBadge = (status: 'pending' | 'approved' | 'rejected' | 'cancelled') => {
    switch (status) {
      case 'approved':
        return <Badge label="Đã duyệt" tone="success" />;
      case 'rejected':
        return <Badge label="Từ chối" tone="danger" />;
      case 'cancelled':
        return <Badge label="Đã huỷ" tone="neutral" />;
      default:
        return <Badge label="Chờ duyệt" tone="warning" />;
    }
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
        <Text className="text-[16px] font-bold text-ink-primary">Gửi đơn xin nghỉ</Text>
      </View>

      <View className="flex-row gap-2 px-5 pb-3 pt-1">
        <Pressable
          onPress={() => setTab('compose')}
          className={cn(
            'flex-1 items-center rounded-full py-2.5',
            tab === 'compose' ? 'bg-primary' : 'bg-surface'
          )}>
          <Text
            className={cn(
              'text-[13px] font-semibold',
              tab === 'compose' ? 'text-white' : 'text-ink-secondary'
            )}>
            Soạn đơn
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('history')}
          className={cn(
            'flex-1 items-center rounded-full py-2.5',
            tab === 'history' ? 'bg-primary' : 'bg-surface'
          )}>
          <Text
            className={cn(
              'text-[13px] font-semibold',
              tab === 'history' ? 'text-white' : 'text-ink-secondary'
            )}>
            Đơn của tôi ({myLeaveRequests.length})
          </Text>
        </Pressable>
      </View>

      {tab === 'compose' ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            className="flex-1 px-5"
            contentContainerStyle={{ paddingBottom: 24, gap: 14 }}
            keyboardShouldPersistTaps="handled">
            <View className="gap-1">
              <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
                Xin nghỉ có kế hoạch.
              </Text>
              <Text className="text-[14px] text-ink-secondary">
                Thông báo sớm để giảng viên hỗ trợ bạn.
              </Text>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-semibold text-ink-primary">Lớp học *</Text>
              <Pressable
                onPress={() => setClassIdx((i) => (i + 1) % activeClasses.length)}
                className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4">
                <Text className="text-[14px] text-ink-primary">{selectedClass.name}</Text>
                <ChevronDown size={18} color={NetHocColors.textMuted} />
              </Pressable>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-semibold text-ink-primary">Ngày nghỉ *</Text>
              <View className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4">
                <TextInput
                  value={dateLabel}
                  onChangeText={setDateLabel}
                  className="flex-1 text-[14px] text-ink-primary"
                />
                <Calendar size={18} color={NetHocColors.textMuted} />
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-semibold text-ink-primary">Buổi học *</Text>
              <View className="h-[48px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-4">
                <TextInput
                  value={sessionLabel}
                  onChangeText={setSessionLabel}
                  className="flex-1 text-[14px] text-ink-primary"
                />
                <Clock size={18} color={NetHocColors.textMuted} />
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-semibold text-ink-primary">Lý do xin nghỉ *</Text>
              <TextInput
                multiline
                textAlignVertical="top"
                value={reason}
                onChangeText={setReason}
                placeholder="Trình bày lý do xin nghỉ..."
                placeholderTextColor={NetHocColors.textMuted}
                className="min-h-[120px] rounded-[14px] border border-border bg-surface p-4 text-[14px] leading-[21px] text-ink-primary"
              />
            </View>

            <View className="gap-2">
              <Text className="text-[16px] font-bold text-ink-primary">Minh chứng</Text>
              <Pressable
                onPress={() => {
                  setHasProof((p) => !p);
                  showToast(hasProof ? 'Đã gỡ minh chứng' : 'Đã đính kèm Giấy_hen_kham.jpg', 'success');
                }}
                className="flex-row items-center gap-2.5 rounded-[14px] border border-dashed border-border bg-surface p-4">
                <Paperclip size={18} color={NetHocColors.primary} />
                <Text className="text-[13px] font-medium text-ink-primary">
                  {hasProof ? 'Giay_hen_kham.jpg (Đã đính kèm)' : 'Đính kèm ảnh giấy khám / minh chứng (tùy chọn)'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>

          <View className="px-5 pb-4 pt-2">
            <Button label="Gửi đơn xin nghỉ" onPress={handleSubmit} />
          </View>
        </KeyboardAvoidingView>
      ) : (
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 32, gap: 12 }}>
          {myLeaveRequests.map((req) => (
            <Card key={req.id} bordered={false} className="gap-2.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 text-[15px] font-bold text-ink-primary">
                  {req.className}
                </Text>
                {statusBadge(req.status)}
              </View>
              <Text className="text-[12px] font-semibold text-primary">
                Ngày nghỉ: {req.sessionDate}
              </Text>
              <Text className="text-[13px] leading-[19px] text-ink-secondary">{req.reason}</Text>

              {req.status === 'pending' ? (
                <View className="flex-row gap-2 pt-1">
                  <Button
                    label="Huỷ đơn"
                    variant="outline"
                    size="sm"
                    onPress={() => setCancelTargetId(req.id)}
                  />
                </View>
              ) : null}
            </Card>
          ))}
        </ScrollView>
      )}

      {/* F049-C — Đơn xin nghỉ — Xác nhận huỷ */}
      <ConfirmModal
        visible={Boolean(cancelTargetId)}
        title="Huỷ đơn xin nghỉ này?"
        description="Đơn xin nghỉ sẽ bị thu hồi và không còn nằm trong hàng chờ duyệt của giảng viên."
        confirmLabel="Xác nhận huỷ"
        cancelLabel="Giữ lại"
        confirmVariant="danger"
        onConfirm={() => {
          if (cancelTargetId) {
            updateLeaveStatus(cancelTargetId, 'cancelled');
            showToast('Đã huỷ đơn xin nghỉ', 'info');
          }
          setCancelTargetId(null);
        }}
        onCancel={() => setCancelTargetId(null)}
      />
    </ScreenContainer>
  );
}
