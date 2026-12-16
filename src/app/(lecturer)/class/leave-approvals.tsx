import { useClass, courseTitle } from '@/features/classes/services';
import { LecturerClassTabs } from '@/features/classes/components/LecturerClassTabs';
import { Attachments, type Meta } from '@/components/ui/Attachments';
import { ROUTES } from '@/constants/routes';
import { errorMessage } from '@/services/api/query';
import { useWrite, useResource } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Button } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Book, Paperclip } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';
import { getInitials } from '@/features/lecturer/mockData';

const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const ATTACHMENT_NAME_MAP: Record<number, string> = {
  0: 'Giấy khám bệnh.jpg',
  1: 'Lịch hẹn khám.pdf',
  2: 'Don_xin_phep_gia_dinh.jpg',
};

type Request = {
  id: string; studentName: string; sessionDate: string; className: string; reason: string;
  status: string; files?: Meta[]; archived?: boolean; feedback?: string;
};
type Response = {
  pendingCount: number; processedCount: number;
  rows: (Pick<Request, 'id' | 'reason' | 'status' | 'files' | 'feedback'> & {
    student: { fullName: string }; meeting: { startsAt: string; class: { name: string; archived: boolean } };
  })[];
};
function rows(data?: Response): Request[] {
  return (data?.rows ?? []).map(({ student, meeting, ...row }) => ({
    ...row, studentName: student.fullName, className: meeting.class.name, archived: meeting.class.archived,
    sessionDate: new Date(meeting.startsAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh' }),
  }));
}

function Decision({ item, rounded, onDone }: { item: Request; rounded: boolean; onDone: () => void }) {
  const update = useMockDbStore(s => s.updateLeaveStatus);
  const show = useToastStore(s => s.show);
  const action = useWrite('/leave/' + item.id, onDone);
  const decide = (status: 'approved' | 'rejected') => {
    const notify = () => show((status === 'approved' ? 'Đã duyệt' : 'Đã từ chối') + ' đơn xin nghỉ của ' + item.studentName + '.', 'success');
    if (APP_CONFIG.useMockApi) {
      update(item.id, status);
      notify();
    } else action.mutate({ status }, { onSuccess: notify });
  };
  return <>
    {action.error && <Text accessibilityRole="alert" className="text-danger">{errorMessage(action.error)}</Text>}
    <View className="flex-row gap-3 min-h-[60px]">
      {(['approved', 'rejected'] as const).map(status => (
        <Pressable key={status} accessibilityRole="button" disabled={action.isPending || action.isSuccess}
          onPress={() => decide(status)} style={{ borderRadius: rounded ? 26 : 12, backgroundColor: status === 'approved' ? '#2563eb' : '#b91c1c' }}
          className="flex-1 h-[52px] items-center justify-center">
          <Text className="text-[14px] font-semibold text-white">
            {action.isPending && action.variables && (action.variables as { status: string }).status === status ? 'Đang lưu…' : status === 'approved' ? 'Duyệt' : 'Từ chối'}
          </Text>
        </Pressable>
      ))}
    </View>
  </>;
}

export default function LecturerLeaveApprovalsScreen() {
  const { classId } = useLocalSearchParams<{ classId?: string }>();
  const demo = APP_CONFIG.useMockApi;
  const [decided, setDecided] = useState(false);
  const [skip, setSkip] = useState(0);
  const [offset, setOffset] = useState(0);
  const course = useClass(!demo && classId ? classId : '');
  const path = '/leave-requests?' + (classId ? 'classId=' + encodeURIComponent(classId) + '&' : '');
  const pending = useResource<Response>(path + 'skip=' + skip, !demo, 30000);
  const processed = useResource<Response>(path + 'processed=true&skip=' + offset, !demo, 30000);
  const refresh = () => {
    if (!demo) {
      void pending.refetch(); void processed.refetch();
      if (classId) void course.refetch();
    }
  };
  const user = useAuthStore((s) => s.user);
  const classes = useMockDbStore((s) => s.classes);
  const leaveRequests = useMockDbStore((s) => s.leaveRequests);
  const showToast = useToastStore((s) => s.show);

  const [filter, setFilter] = useState<'pending' | 'processed'>('pending');

  const lecturerId = user?.role === 'lecturer' ? user.id : 'lec-1';
  const lecturerLeaveRequests = useMemo(() => {
    const classIds = new Set(
      classes.filter((c) => c.lecturerId === lecturerId).map((c) => c.id)
    );
    return leaveRequests.filter((lv) => classIds.has(lv.classId));
  }, [classes, leaveRequests, lecturerId]);

  const pendingList: Request[] = demo ? lecturerLeaveRequests.filter(lv => lv.status === 'pending') : rows(pending.data);
  const processedList: Request[] = demo ? lecturerLeaveRequests.filter(lv => lv.status !== 'pending') : rows(processed.data);
  const pendingCount = demo ? pendingList.length : pending.data?.pendingCount;
  const processedCount = demo ? processedList.length : processed.data?.processedCount;
  const hasPending = !!pendingCount;
  const scoped = !!classId && !demo;
  const pager = (start: number, total: number | undefined, set: (n: number) => void) => !demo && (start > 0 || (total ?? 0) > 50) && (
    <View className="flex-row justify-between">
      <Button label="Trang trước" variant="ghost" fullWidth={false} disabled={!start} onPress={() => set(start - 50)} />
      <Button label="Trang sau" variant="ghost" fullWidth={false} disabled={start + 50 >= (total ?? 0)} onPress={() => set(start + 50)} />
    </View>
  );
  return (
    <ScreenContainer className="bg-white">
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          accessibilityLabel="Quay lại" accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace(ROUTES.LECTURER_TABS.CLASSES)}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Đơn xin nghỉ</Text>
        <Pressable accessibilityLabel="Làm mới" accessibilityRole="button" onPress={refresh} className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] leading-[34px] font-bold text-[#0f172a]">Đơn xin nghỉ của lớp</Text>
        <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">
          {scoped && course.data ? courseTitle(course.data) + ' · Theo dõi và duyệt đơn' : 'Các lớp đang phụ trách · Theo dõi và duyệt đơn xin nghỉ'}
        </Text>

        {scoped && (!course.data || course.error) && <Result query={course}>{() => null}</Result>}
        {/* 2 Filter Chips */}
        <View className="flex-row items-center h-[44px] gap-2">
          <Pressable
            onPress={() => setFilter('pending')}
            className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
              filter === 'pending'
                ? 'bg-[#2563eb] border-[#2563eb]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <Text
              className={`text-[14px] font-medium ${
                filter === 'pending' ? 'text-white' : 'text-[#475569]'
              }`}
            >
              Chờ duyệt ({pendingCount ?? '…'})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter('processed')}
            className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
              filter === 'processed'
                ? 'bg-[#2563eb] border-[#2563eb]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <Text
              className={`text-[14px] font-medium ${
                filter === 'processed' ? 'text-white' : 'text-[#475569]'
              }`}
            >
              Đã xử lý ({processedCount ?? '…'})
            </Text>
          </Pressable>
        </View>

        {filter === 'pending' && (!demo && (pending.error || !pending.data) ?
          <Result query={pending}>{() => null}</Result> : <>
            {hasPending && <>
              <View className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
                <Text className="font-sans text-[18px] text-[#0f172a]">↗</Text>
                <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">{pendingCount} đơn xin nghỉ chờ duyệt</Text>
              </View>
              <Text className="text-[19px] leading-[23px] font-bold text-[#0f172a]">Chờ duyệt</Text>
            </>}
            {!hasPending ? (
              <View className="bg-white min-h-[178px] rounded-[20px] p-6 gap-2.5">
                <View className="self-center w-11 h-11 rounded-[12px] bg-[#dbeafe] items-center justify-center">
                  <Book size={22} color={NetHocColors.primary} />
                </View>
                <Text className="text-[17px] leading-[22px] font-bold text-[#0f172a]">
                  Không có đơn nào cần duyệt
                </Text>
                <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">
                  Bạn đã xử lý hết đơn xin nghỉ. Đơn mới sẽ hiển thị tại đây.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {pendingList.map((lv, idx) => (
                  <View key={lv.id} className="bg-white rounded-[20px] p-4 gap-3">
                    <View className="flex-row items-center gap-3">
                      <View className="w-[40px] h-[40px] rounded-full bg-[#dbeafe] border border-[#e2e8f0] items-center justify-center">
                        <Text className="text-[14px] font-semibold text-[#0f172a]">
                          {getInitials(lv.studentName)}
                        </Text>
                      </View>
                      <View className="flex-1 gap-1">
                        <Text className="text-[17px] leading-[22px] font-bold text-[#0f172a]">
                          {lv.studentName}
                        </Text>
                        <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                          {scoped ? '' : lv.className + ' · '}Xin nghỉ ngày {lv.sessionDate}
                        </Text>
                      </View>
                    </View>

                    <Text className="font-sans text-[14px] text-[#0f172a] leading-[20px]">{lv.reason}</Text>

                    {!demo ? !!lv.files?.length && <Attachments kind="leave" id={lv.id} editable={false} compact files={lv.files} /> :
                    <Pressable
                      onPress={() => showToast('Đang mở tệp minh chứng đính kèm…', 'info')}
                      className="bg-[#f1f5f9] h-[44px] rounded-[12px] px-3 flex-row items-center gap-2"
                    >
                      <Paperclip size={18} color={NetHocColors.textSecondary} />
                      <Text className="font-sans flex-1 text-[12px] text-[#2563eb]" numberOfLines={1}>
                        {ATTACHMENT_NAME_MAP[idx % 3] ?? 'Minh_chung_xin_nghi.pdf'}
                      </Text>
                    </Pressable>}
                    {!lv.archived && <Decision item={lv} rounded={decided} onDone={() => setDecided(true)} />}
                  </View>
                ))}
              </View>
            )}
            {pager(skip, pendingCount, setSkip)}
          </>)}
        {/* Processed Section (shown below Pending or standalone when filter==='processed') */}
        <Text className="text-[19px] leading-[23px] font-bold text-[#0f172a]">Đã xử lý</Text>

        {!demo && (!processed.data || processed.error) ? <Result query={processed}>{() => null}</Result> : processedCount === 0 ? (
          <View className="bg-white rounded-[20px] p-5 items-center">
            <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">Chưa có đơn xin nghỉ nào đã xử lý.</Text>
          </View>
        ) : (
          <View className="gap-3">
            {processedList.map((lv) => {
              const isApproved = lv.status === 'approved';
              return (
                <View key={lv.id} className="bg-white rounded-[20px] p-4 gap-2">
                  <Text className="text-[14px] font-semibold text-[#0f172a]">
                    {lv.studentName} · {lv.sessionDate}
                  </Text>
                  <Text
                    className={`text-[12px] ${isApproved ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}
                  >
                    {isApproved ? 'Đã duyệt · Nghỉ có phép' : 'Đã từ chối'}
                  </Text>
                  <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">Lý do: {lv.reason}</Text>
                  {!!lv.feedback && <Text className="font-sans text-[14px] text-ink-secondary">{lv.feedback}</Text>}
                  {!!lv.files?.length && <Attachments kind="leave" id={lv.id} editable={false} compact files={lv.files} />}
                </View>
              );
            })}
          </View>
        )}
        {pager(offset, processedCount, setOffset)}
      </ScrollView>
      <LecturerClassTabs />
    </ScreenContainer>
  );
}
