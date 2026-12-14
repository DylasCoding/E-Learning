import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCheck, Clock, MoreVertical } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, ConfirmModal } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  type AttendanceStatus,
  INITIAL_CLASS_STUDENTS,
} from '@/features/lecturer/mockData';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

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
    activeBg: 'bg-[#dcfce7]',
    activeBorder: 'border-[#15803d]',
    activeText: 'text-[#15803d]',
  },
  {
    key: 'absent',
    label: 'Vắng',
    activeBg: 'bg-[#fee2e2]',
    activeBorder: 'border-[#b91c1c]',
    activeText: 'text-[#b91c1c]',
  },
  {
    key: 'late',
    label: 'Trễ',
    activeBg: 'bg-[#fef3c7]',
    activeBorder: 'border-[#a45309]',
    activeText: 'text-[#a45309]',
  },
  {
    key: 'excused',
    label: 'Có phép',
    activeBg: 'bg-[#dbeafe]',
    activeBorder: 'border-[#2563eb]',
    activeText: 'text-[#2563eb]',
  },
];

/**
 * F059 — Điểm danh lớp khớp Figma node 759:27172 (mặc định / chưa lưu / đã lưu)
 */
export default function LecturerAttendanceScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);

  const cls = classes.find((c) => c.id === id) ?? classes[0];
  const roster = useMemo(
    () => INITIAL_CLASS_STUDENTS.filter((s) => s.status === 'active'),
    []
  );

  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({
    'stu-1': 'present',
    'stu-2': 'present',
    'stu-3': 'present',
    'stu-4': 'absent',
    'stu-5': 'late',
    'stu-6': 'excused',
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedAtLabel, setSavedAtLabel] = useState<string | null>(null);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  const counts = useMemo(() => {
    const res = { present: 0, absent: 0, late: 0, excused: 0 };
    for (const stu of roster) {
      const status = attendanceMap[stu.id] ?? 'present';
      res[status] += 1;
    }
    return res;
  }, [attendanceMap, roster]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
    setHasUnsavedChanges(true);
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const stu of roster) {
      next[stu.id] = 'present';
    }
    setAttendanceMap(next);
    setHasUnsavedChanges(true);
    showToast('Đã chọn tất cả sinh viên Có mặt', 'info');
  };

  const handleSave = () => {
    setHasUnsavedChanges(false);
    setSavedAtLabel('Đã lưu lúc 07:42');
    showToast('Đã lưu điểm danh buổi học hôm nay', 'success');
  };

  const handleBack = () => {
    if (hasUnsavedChanges) {
      setShowUnsavedModal(true);
      return;
    }
    router.back();
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Header matching Figma F059 */}
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            className="h-9 w-9 items-start justify-center">
            <Image
              source={require('@/assets/figma/icon-back.svg')}
              style={{ width: 22, height: 22 }}
              contentFit="contain"
            />
          </Pressable>
          <View>
            <Text className="text-[16px] font-bold text-ink-primary">Điểm danh lớp</Text>
            <Text className="text-[12px] text-ink-secondary" numberOfLines={1}>
              {cls.name}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_CLASS.ATTENDANCE_HISTORY,
              params: { id: cls.id },
            })
          }
          hitSlop={10}
          className="h-9 w-9 items-center justify-center">
          <MoreVertical size={20} color={NetHocColors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 14 }}
        showsVerticalScrollIndicator={false}>
        {/* Date & Slot row + Save status pill */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="flex-row items-center gap-1.5 rounded-full bg-surface px-3 py-1.5">
              <Clock size={14} color={NetHocColors.primary} />
              <Text className="text-[12px] font-semibold text-ink-primary">
                14/10/2026 · Tiết 1 · 07:30
              </Text>
            </View>
          </View>

          {hasUnsavedChanges ? (
            <Badge label="Chưa lưu" tone="warning" />
          ) : savedAtLabel ? (
            <Badge label={savedAtLabel} tone="success" />
          ) : (
            <Badge label="Đang điểm danh" tone="primary" />
          )}
        </View>

        {/* Live Soft-Blue Summary Banner */}
        <View className="rounded-[16px] bg-primary-soft px-4 py-3.5">
          <View className="flex-row items-center justify-between">
            <View className="items-center">
              <Text className="text-[17px] font-bold text-[#15803d]">{counts.present}</Text>
              <Text className="text-[11px] font-medium text-ink-secondary">Có mặt</Text>
            </View>
            <View className="h-6 w-[1px] bg-primary/20" />
            <View className="items-center">
              <Text className="text-[17px] font-bold text-[#b91c1c]">{counts.absent}</Text>
              <Text className="text-[11px] font-medium text-ink-secondary">Vắng</Text>
            </View>
            <View className="h-6 w-[1px] bg-primary/20" />
            <View className="items-center">
              <Text className="text-[17px] font-bold text-[#a45309]">{counts.late}</Text>
              <Text className="text-[11px] font-medium text-ink-secondary">Trễ</Text>
            </View>
            <View className="h-6 w-[1px] bg-primary/20" />
            <View className="items-center">
              <Text className="text-[17px] font-bold text-primary">{counts.excused}</Text>
              <Text className="text-[11px] font-medium text-ink-secondary">Có phép</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions Row */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={handleMarkAllPresent}
            className="flex-row items-center gap-1.5 rounded-[12px] border border-primary bg-surface px-3.5 py-2 active:bg-primary-soft/50">
            <CheckCheck size={15} color={NetHocColors.primary} />
            <Text className="text-[13px] font-semibold text-primary">Tất cả có mặt</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_CLASS.ATTENDANCE_HISTORY,
                params: { id: cls.id },
              })
            }>
            <Text className="text-[13px] font-semibold text-primary">Lịch sử điểm danh →</Text>
          </Pressable>
        </View>

        {/* Student 4-button attendance cards */}
        <View className="gap-3">
          {roster.map((stu, idx) => {
            const currentStatus = attendanceMap[stu.id] ?? 'present';
            return (
              <View key={stu.id} className="gap-3 rounded-[18px] bg-surface p-4">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-[15px] font-bold text-ink-primary">
                      {idx + 1}. {stu.name}
                    </Text>
                    <Text className="text-[12px] text-ink-secondary">{stu.studentCode}</Text>
                  </View>
                  <Text className="text-[12px] font-semibold text-ink-secondary">
                    {stu.attendanceRate}% chuyên cần
                  </Text>
                </View>

                <View className="flex-row gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = currentStatus === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        onPress={() => setStudentStatus(stu.id, opt.key)}
                        className={cn(
                          'flex-1 items-center rounded-[10px] border py-2',
                          active
                            ? `${opt.activeBg} ${opt.activeBorder}`
                            : 'border-border bg-background'
                        )}>
                        <Text
                          className={cn(
                            'text-[12px] font-semibold',
                            active ? opt.activeText : 'text-ink-secondary'
                          )}
                          numberOfLines={1}>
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
      </ScrollView>

      {/* Bottom CTA */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          label={hasUnsavedChanges ? 'Lưu điểm danh →' : savedAtLabel ? 'Cập nhật điểm danh' : 'Lưu điểm danh →'}
          onPress={handleSave}
        />
      </View>

      <ConfirmModal
        visible={showUnsavedModal}
        title="Thay đổi chưa được lưu"
        description="Bạn vừa cập nhật trạng thái điểm danh. Bạn muốn rời khỏi mà không lưu?"
        confirmLabel="Rời khỏi"
        cancelLabel="Ở lại lưu"
        confirmVariant="danger"
        onCancel={() => setShowUnsavedModal(false)}
        onConfirm={() => {
          setShowUnsavedModal(false);
          router.back();
        }}
      />
    </ScreenContainer>
  );
}
