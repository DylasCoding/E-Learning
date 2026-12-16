import { CreateMeeting, type Meeting } from '@/features/grades/Learning';
import { useClass, useRoster, type Course, type Member } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Result } from '@/components/layout/Resource';
import { Attachments } from '@/components/ui/Attachments';
import { Button } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';
import {
  INITIAL_CLASS_STUDENTS,
  type AttendanceStatus,
} from '@/features/lecturer/mockData';

const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const ACTIVE_STUDENTS = INITIAL_CLASS_STUDENTS.filter((s) => s.status === 'active');

const STATUS_OPTIONS: {
  key: AttendanceStatus;
  label: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
}[] = [
  {
    key: 'present',
    label: 'Có mặt',
    activeBg: '#dcfce7',
    activeBorder: '#15803d',
    activeText: '#15803d',
  },
  {
    key: 'absent',
    label: 'Vắng',
    activeBg: '#fee2e2',
    activeBorder: '#b91c1c',
    activeText: '#b91c1c',
  },
  {
    key: 'late',
    label: 'Trễ',
    activeBg: '#fef3c7',
    activeBorder: '#a45309',
    activeText: '#a45309',
  },
  {
    key: 'excused',
    label: 'Có phép',
    activeBg: '#dbeafe',
    activeBorder: '#2563eb',
    activeText: '#2563eb',
  },
];

function renderStatusIcon(key: AttendanceStatus, color: string) {
  if (key === 'present') return <Check size={18} color={color} />;
  if (key === 'absent') return <X size={18} color={color} />;
  if (key === 'late') return <Clock size={18} color={color} />;
  return <ShieldCheck size={18} color={color} />;
}

const zone = 'Asia/Ho_Chi_Minh';
const dateText = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { timeZone: zone });
const timeText = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { timeZone: zone, hour: '2-digit', minute: '2-digit' });

export default function LecturerAttendanceScreen() {
  const { id, meetingId } = useLocalSearchParams<{ id: string; meetingId?: string }>();
  return APP_CONFIG.useMockApi ? <Attendance id={id} /> : <LiveAttendance id={id} meetingId={meetingId} />;
}

function LiveAttendance({ id, meetingId }: { id: string; meetingId?: string }) {
  const [selected, setSelected] = useState(meetingId);
  const [page, setPage] = useState(0);
  const [skip, setSkip] = useState(0);
  const [creating, setCreating] = useState(false);
  const course = useClass(id);
  const path = '/classes/' + id + '/sessions';
  const sessions = useResource<Meeting[]>(path + '?skip=' + page, !!id, 30000);
  const detail = useResource<Meeting[]>(path + '?meetingId=' + selected, !!selected, 30000);
  const members = useRoster(id, 'active', true, skip);
  const today = dateText(new Date(sessions.dataUpdatedAt).toISOString());
  const first = sessions.data?.find(m => dateText(m.startsAt) === today) ?? sessions.data?.[0];
  const meeting = selected ? (detail.data ? detail.data[0] : sessions.data?.find(m => m.id === selected)) : first;
  // Pin the initial meeting so paging and polling cannot move an in-progress roll call.
  if (!selected && first) setSelected(first.id);
  const select = (next?: string) => { setSelected(next); setSkip(0); };
  const form = <CreateMeeting path={path} onCreated={m => { select(m.id); setCreating(false); }} />;
  if (!course.data || !sessions.data || !members.data || (selected && !meeting)) {
    return <ScreenContainer className="p-5">
      <Result query={course}>{() => null}</Result>
      <Result query={sessions} empty="">{() => null}</Result>
      <Result query={members} empty="">{() => null}</Result>
      {!!selected && <Result query={detail} empty="Không tìm thấy buổi học.">{() => null}</Result>}
      <Button label="Quay lại" variant="ghost" onPress={() => router.back()} />
    </ScreenContainer>;
  }
  const cls = course.data;
  if (!meeting || creating) return <ScreenContainer className="p-5">
    <Button label="Quay lại" variant="ghost" onPress={() => creating ? setCreating(false) : router.back()} />
    <ScrollView>{cls.archived ? <Text>Lớp chưa có buổi học.</Text> : form}</ScrollView>
  </ScreenContainer>;
  const list = sessions.data;
  const chooser = (close: () => void) => <>
    {!cls.archived && <Button label="Tạo buổi học" variant="soft" onPress={() => setCreating(true)} />}
    {list.map(m => <Button key={m.id} variant="ghost"
      label={dateText(m.startsAt) + ' · ' + timeText(m.startsAt) + ' · ' + m.title} onPress={() => { close(); select(m.id); }} />)}
    {page > 0 && <Button variant="ghost" label="Trang trước" onPress={() => setPage(page - 50)} />}
    {list.length === 50 && <Button variant="ghost" label="Trang sau" onPress={() => setPage(page + 50)} />}
  </>;
  return <Attendance key={meeting.id + skip} id={id} live={{
    retry: [course, sessions, members, detail].some(q => q.error)
      ? () => { void course.refetch(); void sessions.refetch(); void members.refetch(); if (selected) void detail.refetch(); }
      : undefined,
    cls, meeting, roster: members.data, skip, setSkip, chooser, today,
  }} />;
}

type Records = Record<string, AttendanceStatus>;
type Live = {
  cls: Course; meeting: Meeting; roster: Member[]; skip: number;
  setSkip: (skip: number) => void; retry?: () => void; chooser: (close: () => void) => React.ReactNode; today: string;
};

function Attendance({ id, live }: { id: string; live?: Live }) {
  const classes = useMockDbStore((s) => s.classes);
  const cls = live?.cls ?? classes.find((c) => c.id === id) ?? classes[0];
  const session = id + ':2026-10-14:1';
  const students = live ? live.roster.map(({ student }) => ({
    id: student.id, name: student.fullName, studentCode: student.studentCode,
  })) : ACTIVE_STUDENTS;
  const m = live?.meeting;
  const archived = live?.cls.archived;
  const showToast = useToastStore(s => s.show);
  const [edits, setEdits] = useState<Records>({});
  const [savedBanner, setSavedBanner] = useState(false);
  const [unsavedDismissed, setUnsavedDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [materials, setMaterials] = useState(false);
  const [demoRecords, setDemoRecords] = useState<Records>(() => live ? {} :
    useMockDbStore.getState().attendance[session] ?? Object.fromEntries(students.map(s => [s.id, 'present'])));
  const approved = new Set(m?.leaves.filter(l => l.status === 'approved').map(l => l.studentId));
  const stored: Records = m ? Object.fromEntries(m.attendance.map(r => [r.studentId, r.status])) : demoRecords;
  const records = { ...stored, ...edits };
  for (const studentId of approved) records[studentId] = 'excused';
  const isDirty = Object.keys(edits).length > 0;
  const summary = { present: 0, absent: 0, late: 0, excused: 0, total: students.length, marked: 0 };
  for (const student of students) {
    const status = records[student.id];
    if (status) { summary[status]++; summary.marked++; }
  }
  const [updated, setUpdated] = useState(0);
  const save = useWrite<{ count: number }>('/sessions/' + m?.id + '/attendance', result => {
    setUpdated(result.count);
    setEdits({});
    setSavedBanner(true);
  });
  usePreventRemove(isDirty || save.isPending, ({ repeat }) => {
    if (!save.isPending) setLeaving(() => repeat);
  });
  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setEdits(old => ({ ...old, [studentId]: status }));
    setSavedBanner(false);
    setUnsavedDismissed(false);
  };
  const persist = (values: Records) => {
    if (live) {
      const entries = students.filter(s => values[s.id]).map(s => ({
        studentId: s.id, status: approved.has(s.id) ? 'excused' : values[s.id],
      }));
      if (!entries.length) return showToast('Chọn trạng thái điểm danh.', 'info');
      return save.mutate({ records: entries });
    }
    useMockDbStore.setState(s => ({ attendance: { ...s.attendance, [session]: values } }));
    setDemoRecords(values);
    setEdits({});
    setSavedBanner(true);
  };
  const handleMarkAllPresent = () => {
    const next: Records = {};
    for (const s of students) next[s.id] = approved.has(s.id) ? 'excused' : 'present';
    persist(next);
  };
  const pluralPages = !!live && live.cls._count.enrollments > 50;
  const blockSwitch = isDirty || save.isPending;
  if (!cls) return null;

  return (
    <ScreenContainer className="bg-white" bottomSafeArea>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.canGoBack() ? router.back() : router.replace(ROUTES.LECTURER_TABS.CLASSES)}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]" numberOfLines={1}>
          Điểm danh · {live?.cls.courseCode || cls.code}
        </Text>
        <Pressable
          accessibilityRole="button" accessibilityLabel="Tùy chọn điểm danh" onPress={() => setMenuOpen(true)}
          className="w-[44px] h-[44px] items-center justify-center"
        >
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] leading-[34px] font-bold text-[#0f172a]">{m && dateText(m.startsAt) !== live?.today ? m.title : 'Buổi học hôm nay'}</Text>

        {live?.retry && <Button variant="soft" label="Không thể cập nhật · Thử lại" onPress={live.retry} />}
        {/* 2 Filter Chips */}
        <Pressable disabled={blockSwitch || !live} onPress={() => setChoosing(true)}
          accessibilityLabel="Chọn buổi học" className="flex-row gap-2 items-center min-h-[44px]">
          <View className="h-[36px] px-[14px] rounded-full bg-[#2563eb] items-center justify-center">
            <Text className="text-[14px] font-medium text-white">{m ? dateText(m.startsAt) : '14/10/2026'}</Text>
          </View>
          <View className="shrink h-[36px] px-[14px] rounded-full bg-white border border-[#e2e8f0] items-center justify-center">
            <Text className="text-[14px] font-medium text-[#475569]" numberOfLines={1}>{m ? m.title + ' · ' + timeText(m.startsAt) : 'Tiết 1 · 07:30'}</Text>
          </View>
        </Pressable>

        <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">
          {[cls.name, cls.room && (/^phòng /i.test(cls.room) ? cls.room : 'Phòng ' + cls.room),
            (live?.cls._count.enrollments ?? summary.total) + ' sinh viên'].filter(Boolean).join(' · ')}
        </Text>

        {/* Status Summary Banner */}
        <View className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
          <Text className="font-sans text-[18px] text-[#0f172a]">↗</Text>
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
            Có mặt {summary.present} · Vắng {summary.absent} · Trễ {summary.late} · Phép{' '}
            {summary.excused}
          </Text>
        </View>

        {/* F059 Unsaved Changes Banner matching Figma */}
        {isDirty && !unsavedDismissed && (
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] px-[15px] py-[15px] flex-row items-start gap-3">
            <View className="w-[44px] h-[44px] rounded-[12px] bg-[#fef3c7] items-center justify-center">
              <Clock size={22} color="#a45309" />
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-[14px] font-semibold text-[#a45309]">Chưa lưu thay đổi</Text>
              <Text className="font-sans text-[12px] text-[#a45309]">
                Nhấn Lưu điểm danh để xác nhận.
              </Text>
            </View>
            <Pressable onPress={() => setUnsavedDismissed(true)} hitSlop={8}>
              <X size={16} color="#a45309" />
            </Pressable>
          </View>
        )}

        {/* F059 Saved Banner */}
        {savedBanner && !isDirty && (
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] px-[15px] py-[15px] flex-row items-center gap-3">
            <View className="w-11 h-11 rounded-[12px] bg-[#dcfce7] items-center justify-center">
              <CheckCircle2 size={22} color="#15803d" />
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-[14px] font-semibold text-[#15803d]">Đã lưu điểm danh</Text>
              <Text className="font-sans text-[12px] text-[#475569]">Đã cập nhật {live ? updated : summary.marked} sinh viên.</Text>
            </View>
            <Pressable onPress={() => setSavedBanner(false)} hitSlop={8}><X size={16} color="#2563eb" /></Pressable>
          </View>
        )}
        {!archived && !!students.length && <Pressable
          disabled={save.isPending} onPress={handleMarkAllPresent}
          className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center">
          <Text className="text-[14px] font-semibold text-[#2563eb]">{pluralPages ? 'Có mặt cả trang' : 'Tất cả có mặt'}</Text>
        </Pressable>}
        {pluralPages && live && <View className="flex-row justify-between">
          <Button disabled={blockSwitch || !live.skip} fullWidth={false} variant="ghost" label="Trang trước" onPress={() => live.setSkip(live.skip - 50)} />
          <Button disabled={blockSwitch || live.skip + 50 >= live.cls._count.enrollments} fullWidth={false} variant="ghost" label="Trang sau" onPress={() => live.setSkip(live.skip + 50)} />
        </View>}

        {/* Section Title */}
        <Text className="text-[19px] leading-[23px] font-bold text-[#0f172a]">
          {pluralPages ? 'Danh sách trang này' : 'Danh sách lớp'} ({summary.total})
        </Text>

        {/* Attendance Roster Cards */}
        <View className="gap-3">
          {students.map((stu) => {
            const current = records[stu.id];
            return (
              <View key={stu.id} className="bg-white rounded-[20px] p-3 gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="flex-1 text-[14px] leading-[18px] font-semibold text-[#0f172a]">{stu.name}</Text>
                  <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">{stu.studentCode}</Text>
                </View>

                <View className="flex-row gap-1.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = current === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        accessibilityRole="button" accessibilityLabel={stu.name + ' · ' + opt.label}
                        accessibilityState={{ selected: active }}
                        disabled={archived || save.isPending || approved.has(stu.id)}
                        onPress={() => setStudentStatus(stu.id, opt.key)}
                        className="flex-1 h-[60px] rounded-[12px] items-center justify-center gap-1"
                        style={{
                          backgroundColor: active ? opt.activeBg : '#f8fafc',
                          borderWidth: active ? 2 : 1,
                          borderColor: active ? opt.activeBorder : '#e2e8f0',
                        }}
                      >
                        {renderStatusIcon(opt.key, active ? opt.activeText : '#475569')}
                        <Text
                          className="font-sans text-[14px] leading-[20px]"
                          style={{ color: active ? opt.activeText : '#475569' }}
                          numberOfLines={1}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>

        <Text className="font-sans text-[12px] text-[#475569]">
          Đã điểm danh {summary.marked}/{summary.total} sinh viên · Có mặt {summary.present} · Vắng{' '}
          {summary.absent} · Trễ {summary.late} · Phép {summary.excused}
        </Text>
      </ScrollView>

      {!archived && !!students.length && <View className="bg-[#f8fafc] px-5 pt-3 pb-4 web:pb-[44px]">
        {save.error && <Text accessibilityRole="alert" className="text-danger">{errorMessage(save.error)}</Text>}
        <Pressable disabled={save.isPending || (savedBanner && !isDirty)}
          accessibilityRole="button" onPress={() => persist(live && isDirty ? edits : records)}
          className={`h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center ${savedBanner && !isDirty ? 'opacity-50' : ''}`}>
          <Text className="text-[14px] font-semibold text-white">{save.isPending ? 'Đang lưu…' :
            savedBanner && !isDirty ? 'Đã lưu điểm danh ✓' : 'Lưu điểm danh →'}</Text>
        </Pressable>
      </View>}
      {live && <>
        <BottomSheet visible={choosing} scrollable title="Chọn buổi học" onClose={() => setChoosing(false)}>
          {live.chooser(() => setChoosing(false))}
        </BottomSheet>
        <BottomSheet visible={materials} scrollable title="Tài liệu buổi học" onClose={() => setMaterials(false)}>
          <Attachments kind="meeting" id={live.meeting.id} editable={!archived} />
        </BottomSheet>
      </>}

      {/* Quick Nav Sheet (F059 -> F060 / F061) */}
      <BottomSheet
        visible={menuOpen}
        title="Điểm truy cập điểm danh"
        onClose={() => setMenuOpen(false)}
      >
        <View className="gap-2">
          {live && <>
            <Button label="Chọn buổi học" disabled={blockSwitch} variant="soft" onPress={() => { setMenuOpen(false); setChoosing(true); }} />
            <Button label="Tài liệu buổi học" variant="soft" onPress={() => { setMenuOpen(false); setMaterials(true); }} />
          </>}
          <Pressable accessibilityRole="button"
            onPress={() => {
              setMenuOpen(false);
              router.push({
                pathname: ROUTES.LECTURER_CLASS.ATTENDANCE_HISTORY,
                params: { id: cls.id, ...(m ? { month: new Date(Date.parse(m.startsAt) + 7 * 3600000).toISOString().slice(0, 7) } : {}) },
              });
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[12px] bg-[#f8fafc]"
          >
            <Clock size={20} color={NetHocColors.primary} />
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              Lịch sử điểm danh
            </Text>
            <ChevronRight size={18} color={NetHocColors.textSecondary} />
          </Pressable>
          <Pressable accessibilityRole="button"
            onPress={() => {
              setMenuOpen(false);
              router.push({ pathname: ROUTES.LECTURER_CLASS.LEAVE_APPROVALS, params: { classId: id } });
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[12px] bg-[#f8fafc]"
          >
            <FileText size={20} color={NetHocColors.primary} />
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              Duyệt đơn xin nghỉ
            </Text>
            <ChevronRight size={18} color={NetHocColors.textSecondary} />
          </Pressable>
        </View>
      </BottomSheet>

      <ConfirmModal
        visible={!!leaving}
        title="Chưa lưu điểm danh"
        description="Rời màn hình và bỏ thay đổi điểm danh?"
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Tiếp tục chỉnh sửa"
        onCancel={() => setLeaving(null)}
        onConfirm={() => {
          setEdits({});
          setLeaving(null);
          leaving?.();
        }}
      />
    </ScreenContainer>
  );
}
