import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Documents from 'expo-document-picker';
import * as Crypto from 'expo-crypto';
import { useMutation } from '@tanstack/react-query';
import { Calendar, Clock, Paperclip, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout';
import { Hint, Result } from '@/components/layout/Resource';
import { Badge, BottomSheet, Button } from '@/components/ui';
import { Attachments } from '@/components/ui/Attachments';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { ROUTES } from '@/constants/routes';
import { apiClient } from '@/services/api/client';
import { useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import { uploadAttachment } from '@/services/storage/upload';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiResponse } from '@/types';
import {
  ClassField,
  dateLabel,
  duration,
  leaveLabels,
  localDay,
  MonthBar,
  timeLabel,
  useStudentSessions,
  type Leave,
  type Session,
} from './StudentSessions';

type CalendarState = ReturnType<typeof useStudentSessions>;
const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const body = { paddingHorizontal: 20, paddingVertical: 16, gap: 20 };
const bottom = {
  paddingHorizontal: 20,
  paddingTop: 16,
  paddingBottom: Platform.OS === 'web' ? 44 : 16,
  gap: 10,
};

export function StudentLeave() {
  const c = useStudentSessions();
  const [choice, select] = useState(c.params.meetingId);
  const [request, show] = useState(c.params.leaveId);
  const [sheet, open] = useState<'date' | 'time'>();
  const rows = c.sessions.data ?? [];
  const meeting =
    rows.find((m) => m.id === choice) ??
    rows.find((m) => localDay(m.startsAt) === c.today) ??
    rows.at(-1);
  const record = meeting?.leaves.find((l) => l.id === request);
  const active = meeting?.leaves.find((l) => l.status === 'pending' || l.status === 'approved');
  const status = record ?? active;
  const day = meeting && localDay(meeting.startsAt);
  const back = () =>
    router.replace({
      pathname: ROUTES.STUDENT_GRADES.ATTENDANCE,
      params: { classId: c.id, month: c.month },
    });
  const reset = (id?: string) => {
    select(id);
    show(undefined);
    router.setParams({ leaveId: '', meetingId: id ?? '' });
    open(undefined);
  };
  return (
    <ScreenContainer bottomSafeArea>
      <ClassHeader
        title="Gửi đơn xin nghỉ"
        back={() => (router.canGoBack() ? router.back() : back())}
      />
      {!c.id ? (
        <Result query={c.first} empty="Chưa có lớp học">
          {() => null}
        </Result>
      ) : (
        <Result query={c.course}>
          {() =>
            c.sessions.error || !c.sessions.data ? (
              <Result query={c.sessions}>{() => null}</Result>
            ) : meeting && status && status.status !== 'draft' ? (
              <LeaveDetails
                key={status.id}
                c={c}
                m={meeting}
                item={status}
                back={back}
                compose={() => reset(meeting.id)}
              />
            ) : (
              <Compose
                key={c.id + c.month + meeting?.id}
                c={c}
                m={meeting}
                reset={reset}
                open={open}
                show={show}
              />
            )
          }
        </Result>
      )}
      <BottomSheet
        scrollable
        visible={!!sheet}
        title={sheet === 'date' ? 'Ngày nghỉ' : 'Buổi học'}
        onClose={() => open(undefined)}
      >
        {sheet === 'date' && (
          <View className="py-4">
            <MonthBar calendar={c} />
          </View>
        )}
        {c.sessions.error || !c.sessions.data ? (
          <Result query={c.sessions}>{() => null}</Result>
        ) : !rows.length ? (
          <Hint>Không có buổi học trong tháng này.</Hint>
        ) : sheet === 'date' ? (
          Array.from(new Map(rows.map((m) => [localDay(m.startsAt), m])).values())
            .reverse()
            .map((m) => (
              <Button
                key={m.id}
                label={dateLabel(m.startsAt)}
                variant={day === localDay(m.startsAt) ? 'soft' : 'ghost'}
                onPress={() => reset(m.id)}
              />
            ))
        ) : (
          rows
            .filter((m) => localDay(m.startsAt) === day)
            .reverse()
            .map((m) => (
              <Button
                key={m.id}
                label={timeLabel(m.startsAt) + '–' + timeLabel(m.endsAt) + ' · ' + m.title}
                variant={m.id === meeting?.id ? 'soft' : 'ghost'}
                onPress={() => reset(m.id)}
              />
            ))
        )}
      </BottomSheet>
    </ScreenContainer>
  );
}

function Choice({
  label,
  value,
  icon,
  press,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  press: () => void;
}) {
  return (
    <View className="gap-2">
      <Text className="text-[13px] leading-5 text-ink-primary">{label} *</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        className="h-12 flex-row items-center justify-between rounded-xl border border-border bg-surface px-4"
        onPress={press}
      >
        <Text className="text-[14px] text-ink-primary">{value}</Text>
        {icon}
      </Pressable>
    </View>
  );
}
function Compose({
  c,
  m,
  reset,
  open,
  show,
}: {
  c: CalendarState;
  m?: Session;
  reset: () => void;
  open: (sheet: 'date' | 'time') => void;
  show: (id: string) => void;
}) {
  const draft = m?.leaves.find((l) => l.status === 'draft');
  const [reason, edit] = useState(draft?.reason ?? '');
  const owner = useAuthStore((s) => s.user?.id);
  const path = '/sessions/' + m?.id + '/leave';
  const proof = useMutation({
    mutationFn: async (action: 'pick' | { remove: string }) => {
      if (!m || !owner || owner !== useAuthStore.getState().user?.id) throw Error();
      if (action !== 'pick') {
        await apiClient.delete('/files/' + action.remove);
        return;
      }
      const result = await Documents.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || owner !== useAuthStore.getState().user?.id) return;
      const file = result.assets[0];
      if ((file.size ?? 0) > 32 * 1024 * 1024) throw Error();
      const target =
        draft ?? (await apiClient.post<ApiResponse<Leave>>(path, { draft: true, reason })).data;
      if (owner !== useAuthStore.getState().user?.id) return;
      const form = new FormData();
      form.append(
        'file',
        file.file ?? ({ uri: file.uri, name: file.name, type: file.mimeType } as unknown as Blob),
      );
      await uploadAttachment(
        { kind: 'leave', resourceId: target.id, requestId: Crypto.randomUUID() },
        form,
        useAuthStore.getState,
      );
    },
    onSettled: async () => {
      if (owner === useAuthStore.getState().user?.id) await c.sessions.refetch();
    },
  });
  const submit = useWrite<Leave>(path, async (item) => {
    router.setParams({ classId: c.id, month: c.month, meetingId: m?.id, leaveId: item.id });
    show(item.id);
    await c.sessions.refetch();
  });
  const busy = proof.isPending || submit.isPending;
  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={body}>
        <Text className="text-[26px] leading-[31px] font-bold text-ink-primary">
          Xin nghỉ có kế hoạch.
        </Text>
        <Text className="text-[14px] leading-5 text-ink-secondary">
          Thông báo sớm để giảng viên hỗ trợ bạn.
        </Text>
        <View pointerEvents={busy ? 'none' : 'auto'} className="gap-5">
          <ClassField calendar={c} required onChange={reset} />
          <Choice
            label="Ngày nghỉ"
            value={
              m
                ? dateLabel(m.startsAt) +
                  ' · ' +
                  weekdays[new Date(localDay(m.startsAt)).getUTCDay()]
                : 'Chọn ngày nghỉ'
            }
            icon={<Calendar size={20} color="#aaa" />}
            press={() => open('date')}
          />
          <Choice
            label="Buổi học"
            value={m ? duration(m) : 'Chọn buổi học'}
            icon={<Clock size={20} color="#aaa" />}
            press={() => open(m ? 'time' : 'date')}
          />
        </View>
        {!m && <Hint>Không có buổi học trong tháng này. Hãy chọn tháng khác.</Hint>}
        <View className="gap-2">
          <Text className="text-[13px] leading-5 text-ink-primary">Lý do xin nghỉ *</Text>
          <TextInput
            accessibilityLabel="Lý do xin nghỉ"
            multiline
            textAlignVertical="top"
            maxLength={10000}
            value={reason}
            editable={!busy}
            onChangeText={edit}
            placeholder="Nhập lý do xin nghỉ"
            className="h-[147px] rounded-xl border border-border bg-surface p-[14px] text-[15px] leading-[23px] text-ink-secondary"
          />
        </View>
        <Text className="text-[18px] leading-[26px] font-semibold text-ink-primary">
          Minh chứng
        </Text>
        {draft?.files.map((file) => (
          <View
            key={file.id}
            className="flex-row items-center gap-3 rounded-xl bg-[#f1f5f9] px-4 py-3"
          >
            <Paperclip color="#aaa" size={20} />
            <View className="flex-1 gap-1">
              <Text className="text-[13px] font-semibold text-ink-primary">
                {file.filename ?? file.mime}
              </Text>
              <Hint>{Math.ceil(file.size / 1024)} KB</Hint>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xóa minh chứng"
              hitSlop={10}
              disabled={busy}
              onPress={() => proof.mutate({ remove: file.id })}
            >
              <Trash2 color="#dc2626" size={20} />
            </Pressable>
          </View>
        ))}
        <Button
          variant="soft"
          label={proof.isError ? 'Thử lại' : 'Thêm minh chứng'}
          leftIcon={<Paperclip size={18} color="#2563eb" />}
          disabled={!m || busy}
          loading={proof.isPending}
          onPress={() => proof.mutate('pick')}
        />
        <Hint>PDF, JPG, PNG · Tối đa 32 MB/tệp</Hint>
        {proof.isError && <Hint>Không thể cập nhật minh chứng. Kiểm tra tệp và kết nối.</Hint>}
      </ScrollView>
      <View style={bottom}>
        {!!submit.error && <Hint>{errorMessage(submit.error)}</Hint>}
        <Button
          label="Gửi đơn xin nghỉ"
          size="lg"
          loading={submit.isPending}
          disabled={!m || !reason.trim() || busy || c.course.data?.archived}
          onPress={() => submit.mutate({ reason: reason.trim(), draftId: draft?.id })}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function LeaveDetails({
  c,
  m,
  item,
  back,
  compose,
}: {
  c: CalendarState;
  m: Session;
  item: Leave;
  back: () => void;
  compose: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const cancel = useWrite('/leave/' + item.id, () => {
    setConfirm(false);
    back();
  });
  const pending = item.status === 'pending';
  const approved = item.status === 'approved';
  const rejected = item.status === 'rejected';
  const teacher = c.course.data?.lecturer.fullName;
  const date = dateLabel(m.startsAt);
  const info = [
    ['Ngày xin nghỉ', date],
    ['Buổi học', duration(m)],
    ['Người duyệt', 'GV ' + teacher],
  ];
  return (
    <>
      <ScrollView contentContainerStyle={body}>
        <Text className="text-[26px] leading-[31px] font-bold text-ink-primary">
          Đơn xin nghỉ của bạn
        </Text>
        {item.submittedAt && (
          <Text className="text-[14px] leading-5 text-ink-secondary">
            Gửi lúc {timeLabel(item.submittedAt)} · {dateLabel(item.submittedAt)}
          </Text>
        )}
        <Badge
          label={leaveLabels[item.status]}
          tone={approved ? 'success' : rejected ? 'danger' : 'warning'}
          className="h-[25px] justify-center"
        />
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <Text className="text-[14px] leading-5 font-semibold text-ink-primary">
            {c.course.data?.name}
          </Text>
          {info.map(([label, value]) => (
            <View key={label} className="flex-row justify-between gap-2">
              <Text className="text-[12px] leading-[17px] text-ink-secondary">{label}</Text>
              <Text className="flex-1 text-right text-[13px] leading-[17px] font-semibold text-ink-primary">
                {value}
              </Text>
            </View>
          ))}
        </View>
        <Text className="text-[18px] leading-[26px] font-semibold text-ink-primary">
          Lý do xin nghỉ
        </Text>
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <Text className="text-[14px] leading-5 text-ink-primary">{item.reason}</Text>
          {!!item.files.length && (
            <View className="rounded-xl bg-[#f1f5f9] p-3">
              <Attachments kind="leave" id={item.id} files={item.files} editable={false} />
            </View>
          )}
        </View>
        <View
          className={
            'gap-1.5 rounded-xl p-[14px] ' +
            (pending
              ? 'bg-warning-soft'
              : approved
                ? 'bg-success-soft'
                : rejected
                  ? 'bg-danger-soft'
                  : 'bg-surface')
          }
        >
          <Text className="text-[14px] font-semibold text-ink-primary">
            {pending
              ? 'Đang chờ giảng viên phê duyệt'
              : (approved ? 'Đã được phê duyệt' : rejected ? 'Chưa được phê duyệt' : 'Đã hủy') +
                ' · ' +
                timeLabel(item.updatedAt) +
                ', ' +
                dateLabel(item.updatedAt).slice(0, 5)}
          </Text>
          {pending && (
            <Hint>
              Bạn sẽ nhận thông báo khi có phản hồi. Có thể thu hồi đơn trước khi được duyệt.
            </Hint>
          )}
          {approved && (
            <Hint>
              Buổi {date.slice(0, 5)} đã được ghi nhận có phép. Nhớ xem lại tài liệu sau buổi học
              nhé!
            </Hint>
          )}
          {!!item.feedback && (
            <Hint>
              GV {teacher} · {item.feedback}
            </Hint>
          )}
        </View>
      </ScrollView>
      <View style={bottom}>
        <Button label="Về điểm danh của tôi" size="lg" onPress={back} />
        {pending ? (
          <Button
            label="Thu hồi đơn"
            variant="outline"
            size="lg"
            onPress={() => setConfirm(true)}
          />
        ) : (
          !approved && <Button label="Tạo đơn mới" variant="outline" size="lg" onPress={compose} />
        )}
      </View>
      <Modal
        transparent
        visible={confirm && pending}
        animationType="fade"
        onRequestClose={() => setConfirm(false)}
      >
        <View
          className="flex-1 items-center justify-center bg-ink-primary/50 px-5"
          style={{ paddingTop: 36 }}
        >
          <View className="w-full max-w-[350px] gap-4 rounded-[16px] bg-surface p-6">
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-danger-soft">
                <Trash2 color="#dc2626" size={20} />
              </View>
              <Text className="text-[18px] font-bold text-ink-primary">Hủy đơn xin nghỉ?</Text>
            </View>
            <Text className="text-[14px] leading-5 text-ink-secondary">
              Đơn nghỉ ngày {date} sẽ được thu hồi và không còn chờ giảng viên duyệt. Bạn có thể gửi
              đơn mới khi cần.
            </Text>
            {!!cancel.error && <Hint>{errorMessage(cancel.error)}</Hint>}
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Button
                  size="lg"
                  label="Giữ đơn"
                  variant="outline"
                  disabled={cancel.isPending}
                  onPress={() => setConfirm(false)}
                />
              </View>
              <View className="flex-1">
                <Button
                  size="lg"
                  label="Hủy đơn"
                  variant="danger"
                  loading={cancel.isPending}
                  onPress={() => cancel.mutate({ status: 'cancelled' })}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
