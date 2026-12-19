import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';
import {
  type AttendanceStatus,
} from '@/features/lecturer/mockData';
import { APP_CONFIG } from '@/constants/config';
import { saveAttendance, useAttendanceSession, useClassStudents, useEditable } from '@/features/live/lecturer';
import { remote } from '@/features/live/useLive';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');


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

export default function LecturerAttendanceScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);

  const cls = useMemo(
    () => classes.find((c) => c.id === id) ?? classes[0],
    [classes, id]
  );

  const { data: roster } = useClassStudents(cls?.id);
  const ACTIVE_STUDENTS = useMemo(() => roster.filter((s) => s.status === 'active'), [roster]);
  const { data: session } = useAttendanceSession(cls?.id);
  const live = !APP_CONFIG.useMockApi;
  // Unmarked students default to present; saved marks come from the session.
  const savedRecords = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {};
    ACTIVE_STUDENTS.forEach((stu) => {
      map[stu.id] = session?.records[stu.id] ?? 'present';
    });
    return map;
  }, [ACTIVE_STUDENTS, session]);
  const [records, setRecords] = useEditable(savedRecords);

  const [isDirty, setIsDirty] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [unsavedDismissed, setUnsavedDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const summary = useMemo(() => {
    // Offline fixtures list 5 students out of a class of 40.
    let present = live ? 0 : 31;
    let absent = live ? 0 : 2;
    let late = live ? 0 : 1;
    let excused = live ? 0 : 1;

    Object.values(records).forEach((st) => {
      if (st === 'present') present += 1;
      else if (st === 'absent') absent += 1;
      else if (st === 'late') late += 1;
      else excused += 1;
    });
    return { present, absent, late, excused, total: present + absent + late + excused };
  }, [records, live]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setRecords((prev) => ({ ...prev, [studentId]: status }));
    setIsDirty(true);
    setSavedBanner(false);
    setUnsavedDismissed(false);
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    ACTIVE_STUDENTS.forEach((s) => {
      next[s.id] = 'present';
    });
    setRecords(() => next);
    setIsDirty(false);
    setSavedBanner(true);
    showToast('Đã đánh dấu tất cả sinh viên có mặt và lưu.', 'success');
    if (session && cls) remote(() => saveAttendance(cls.id, session.id, next), 'Không lưu được điểm danh.');
  };

  const handleSave = () => {
    if (live && !session) {
      showToast('Lớp chưa có buổi học nào để điểm danh.', 'warning');
      return;
    }
    if (session && cls) remote(() => saveAttendance(cls.id, session.id, records), 'Không lưu được điểm danh.');
    setIsDirty(false);
    setSavedBanner(true);
    showToast(`Đã lưu điểm danh (${summary.present} có mặt, ${summary.absent} vắng).`, 'success');
  };

  const handleBackPress = () => {
    if (isDirty) {
      setLeaveConfirmOpen(true);
    } else {
      router.back();
    }
  };

  if (!cls) return null;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={handleBackPress}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]" numberOfLines={1}>
          Điểm danh · {cls.code}
        </Text>
        <Pressable
          onPress={() => setMenuOpen(true)}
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
        <Text className="text-[24px] font-bold text-[#0f172a]">
          {live ? (session?.title ?? 'Chưa có buổi học') : 'Buổi học hôm nay'}
        </Text>

        {/* 2 Filter Chips */}
        <View className="flex-row gap-2">
          <View className="h-[36px] px-[14px] rounded-full bg-[#2563eb] items-center justify-center">
            <Text className="text-[14px] font-medium text-white">
              {live ? (session?.dateLabel ?? '—') : '14/10/2026'}
            </Text>
          </View>
          <View className="h-[36px] px-[14px] rounded-full bg-white border border-[#e2e8f0] items-center justify-center">
            <Text className="text-[14px] font-medium text-[#475569]">
              {live ? (session?.timeLabel ?? '—') : 'Tiết 1 · 07:30'}
            </Text>
          </View>
        </View>

        <Text className="text-[14px] text-[#475569]">
          {cls.name} · {cls.room} · {summary.total} sinh viên
        </Text>

        {/* Status Summary Banner */}
        <View className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
          <Text className="text-[18px] text-[#0f172a]">↗</Text>
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
            Có mặt {summary.present} · Vắng {summary.absent} · Trễ {summary.late} · Phép{' '}
            {summary.excused}
          </Text>
        </View>

        {/* F059 Unsaved Changes Banner matching Figma */}
        {isDirty && !unsavedDismissed && (
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 flex-row items-start gap-3">
            <View className="w-[44px] h-[44px] rounded-[12px] bg-[#fef3c7] items-center justify-center">
              <Clock size={22} color="#a45309" />
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-[14px] font-semibold text-[#a45309]">Chưa lưu thay đổi</Text>
              <Text className="text-[12px] text-[#a45309]">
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
          <View className="bg-[#dcfce7] border border-[#bbf7d0] rounded-[12px] p-3.5 flex-row items-center gap-2.5">
            <CheckCircle2 size={20} color="#15803d" />
            <Text className="flex-1 text-[13px] font-semibold text-[#15803d]">
              Đã lưu điểm danh buổi học hôm nay.
            </Text>
          </View>
        )}

        {/* Secondary CTA: Tất cả có mặt */}
        <Pressable
          onPress={handleMarkAllPresent}
          className="h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-[#2563eb]">Tất cả có mặt</Text>
        </Pressable>

        {/* Section Title */}
        <Text className="text-[19px] font-bold text-[#0f172a] mt-1">
          Danh sách lớp ({summary.total})
        </Text>

        {/* Attendance Roster Cards */}
        <View className="gap-3">
          {ACTIVE_STUDENTS.map((stu) => {
            const current = records[stu.id] ?? 'present';
            return (
              <View key={stu.id} className="bg-white rounded-[20px] p-3 gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[14px] font-semibold text-[#0f172a]">{stu.name}</Text>
                  <Text className="text-[12px] text-[#475569]">{stu.studentCode}</Text>
                </View>

                <View className="flex-row gap-1.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = current === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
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
                          className="text-[13px]"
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

        <Text className="text-[12px] text-[#475569]">
          Đã điểm danh {summary.total}/{summary.total} sinh viên · Có mặt {summary.present} · Vắng{' '}
          {summary.absent} · Trễ {summary.late} · Phép {summary.excused}
        </Text>
      </ScrollView>

      {/* Fixed Primary Action */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-5">
        <Pressable
          onPress={handleSave}
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">Lưu điểm danh →</Text>
        </Pressable>
      </View>

      {/* Quick Nav Sheet (F059 -> F060 / F061) */}
      <BottomSheet
        visible={menuOpen}
        title="Điểm truy cập điểm danh"
        onClose={() => setMenuOpen(false)}
      >
        <View className="gap-2">
          <Pressable
            onPress={() => {
              setMenuOpen(false);
              router.push({
                pathname: ROUTES.LECTURER_CLASS.ATTENDANCE_HISTORY,
                params: { id: cls.id },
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
          <Pressable
            onPress={() => {
              setMenuOpen(false);
              router.push(ROUTES.LECTURER_CLASS.LEAVE_APPROVALS);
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
        visible={leaveConfirmOpen}
        title="Chưa lưu điểm danh"
        description="Bạn có thay đổi điểm danh chưa được lưu. Lưu trước khi rời khỏi màn hình?"
        confirmLabel="Lưu & rời đi"
        cancelLabel="Bỏ thay đổi"
        onCancel={() => {
          setLeaveConfirmOpen(false);
          router.back();
        }}
        onConfirm={() => {
          handleSave();
          setLeaveConfirmOpen(false);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}
