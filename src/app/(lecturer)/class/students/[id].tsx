import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Search, UserPlus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  getInitials,
  INITIAL_CLASS_STUDENTS,
  type LecturerStudentItem,
} from '@/features/lecturer/mockData';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type StudentTab = 'enrolled' | 'pending';

/**
 * F056 — Quản lý sinh viên trong lớp (Danh sách & Chờ duyệt)
 */
export default function LecturerClassStudentsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);

  const cls = classes.find((c) => c.id === id) ?? classes[0];

  const [activeTab, setActiveTab] = useState<StudentTab>('enrolled');
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState<LecturerStudentItem[]>(INITIAL_CLASS_STUDENTS);

  const enrolledList = useMemo(
    () =>
      students.filter(
        (s) =>
          s.status === 'active' &&
          (s.name.toLowerCase().includes(search.trim().toLowerCase()) ||
            s.studentCode.toLowerCase().includes(search.trim().toLowerCase()))
      ),
    [students, search]
  );

  const pendingList = useMemo(
    () =>
      students.filter(
        (s) =>
          s.status === 'pending' &&
          (s.name.toLowerCase().includes(search.trim().toLowerCase()) ||
            s.studentCode.toLowerCase().includes(search.trim().toLowerCase()))
      ),
    [students, search]
  );

  const totalEnrolled = students.filter((s) => s.status === 'active').length;
  const totalPending = students.filter((s) => s.status === 'pending').length;

  const handleApprove = (student: LecturerStudentItem) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === student.id ? { ...s, status: 'active' } : s))
    );
    showToast(`Đã duyệt ${student.name} vào lớp`, 'success');
  };

  const handleReject = (student: LecturerStudentItem) => {
    setStudents((prev) => prev.filter((s) => s.id !== student.id));
    showToast(`Đã từ chối yêu cầu của ${student.name}`, 'info');
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Top borderless header */}
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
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
          <View>
            <Text className="text-[16px] font-bold text-ink-primary">Quản lý sinh viên</Text>
            <Text className="text-[12px] text-ink-secondary" numberOfLines={1}>
              {cls.name}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() =>
            router.push({ pathname: ROUTES.LECTURER_CLASS.ADD_STUDENTS, params: { id: cls.id } })
          }
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-full bg-primary-soft">
          <UserPlus size={18} color={NetHocColors.primary} />
        </Pressable>
      </View>

      {/* Search + Segmented Pills */}
      <View className="gap-3 px-5 pb-3 pt-2">
        <View className="h-11 flex-row items-center gap-2.5 rounded-[14px] bg-surface px-3.5">
          <Search size={18} color={NetHocColors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Tìm theo tên hoặc MSSV…"
            placeholderTextColor={NetHocColors.textSecondary}
            className="flex-1 text-[14px] text-ink-primary"
          />
        </View>

        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => setActiveTab('enrolled')}
            className={cn(
              'flex-1 items-center rounded-full py-2.5',
              activeTab === 'enrolled' ? 'bg-primary' : 'bg-surface'
            )}>
            <Text
              className={cn(
                'text-[13px] font-semibold',
                activeTab === 'enrolled' ? 'text-white' : 'text-ink-secondary'
              )}>
              Danh sách ({totalEnrolled})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('pending')}
            className={cn(
              'flex-1 items-center rounded-full py-2.5',
              activeTab === 'pending' ? 'bg-primary' : 'bg-surface'
            )}>
            <Text
              className={cn(
                'text-[13px] font-semibold',
                activeTab === 'pending' ? 'text-white' : 'text-ink-secondary'
              )}>
              Chờ duyệt ({totalPending})
            </Text>
          </Pressable>
        </View>
      </View>

      {/* List Body */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
        showsVerticalScrollIndicator={false}>
        {activeTab === 'enrolled' ? (
          enrolledList.length === 0 ? (
            <EmptyState
              title="Không tìm thấy sinh viên"
              description="Thử nhập từ khóa khác hoặc thêm sinh viên mới vào lớp."
              actionLabel="+ Thêm sinh viên"
              onAction={() =>
                router.push({ pathname: ROUTES.LECTURER_CLASS.ADD_STUDENTS, params: { id: cls.id } })
              }
            />
          ) : (
            enrolledList.map((stu) => (
              <Pressable
                key={stu.id}
                onPress={() =>
                  router.push({
                    pathname: ROUTES.LECTURER_CLASS.STUDENT_PROFILE,
                    params: { id: stu.id, classId: cls.id },
                  })
                }
                className="flex-row items-center gap-3.5 rounded-[18px] bg-surface p-4 active:opacity-80">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
                  <Text className="text-[14px] font-bold text-primary">
                    {getInitials(stu.name)}
                  </Text>
                </View>

                <View className="flex-1 gap-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-[15px] font-bold text-ink-primary">{stu.name}</Text>
                    {stu.riskLevel === 'warning' ? (
                      <Badge label="Cần chú ý" tone="warning" />
                    ) : null}
                  </View>
                  <Text className="text-[12px] text-ink-secondary">
                    {stu.studentCode} · Chuyên cần {stu.attendanceRate}% · TB {stu.gpa.toFixed(1)}
                  </Text>
                </View>

                <ChevronRight size={18} color={NetHocColors.textSecondary} />
              </Pressable>
            ))
          )
        ) : pendingList.length === 0 ? (
          <EmptyState
            title="Không có yêu cầu chờ duyệt"
            description="Tất cả yêu cầu tham gia lớp của sinh viên đã được xử lý."
          />
        ) : (
          pendingList.map((stu) => (
            <View key={stu.id} className="gap-3.5 rounded-[20px] bg-surface p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
                  <Text className="text-[14px] font-bold text-primary">
                    {getInitials(stu.name)}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-bold text-ink-primary">{stu.name}</Text>
                  <Text className="text-[12px] text-ink-secondary">
                    {stu.studentCode} · {stu.email}
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-ink-secondary">
                    Gửi yêu cầu: {stu.requestedAt}
                  </Text>
                </View>
              </View>

              <View className="flex-row gap-2.5">
                <Pressable
                  onPress={() => handleApprove(stu)}
                  className="flex-1 items-center rounded-[12px] bg-primary py-2.5 active:opacity-85">
                  <Text className="text-[13px] font-semibold text-white">Duyệt vào lớp</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleReject(stu)}
                  className="flex-1 items-center rounded-[12px] bg-[#fee2e2] py-2.5 active:opacity-85">
                  <Text className="text-[13px] font-semibold text-[#b91c1c]">Từ chối</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Bottom CTA */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          label="+ Thêm sinh viên"
          onPress={() =>
            router.push({ pathname: ROUTES.LECTURER_CLASS.ADD_STUDENTS, params: { id: cls.id } })
          }
        />
      </View>
    </ScreenContainer>
  );
}
