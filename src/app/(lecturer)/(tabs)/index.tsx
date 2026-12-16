import { ClassCover } from '@/features/classes/components/ClassCover';
import { courseTitle, useClasses, useHome } from '@/features/classes/services';
import { useResource } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Book } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { useProfilePhoto } from '@/features/profile/useProfilePhoto';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useDevScenarioStore } from '@/store';

const CLASS_COVER_IMG = require('../../../../assets/figma/lecturer-class-cover.png');
const PENCIL_BLUE_ICON = require('../../../../assets/figma/tab-pencil-blue.svg');
const CALENDAR_BLUE_ICON = require('../../../../assets/figma/icon-calendar-blue.svg');

const TODAY_SCHEDULE = [
  {
    id: 'sch-1',
    classId: 'cls-rn02',
    title: 'Lập trình Di động React Native · RN02',
    time: '09:20–10:50',
    detail: 'Phòng Lab A305 · Expo Router & Trạng thái tải',
    done: true,
  },
  {
    id: 'sch-2',
    classId: 'cls-ux01',
    title: 'Thiết kế giao diện UX01 · K7M2QX',
    time: '18:00–19:30',
    detail: 'Phòng B204 · Tư duy thiết kế & Component Variants',
    done: false,
  },
];

function ProgressRing({ progress = 0.25 }: { progress?: number }) {
  return (
    <View className="w-[18px] h-[18px] rounded-full border-[2px] border-[#e2e8f0] items-center justify-center relative">
      <View
        className="w-[18px] h-[18px] rounded-full border-[2px] border-transparent absolute"
        style={{
          borderTopColor: NetHocColors.primary,
          borderRightColor: progress >= 0.5 ? NetHocColors.primary : 'transparent',
        }}
      />
    </View>
  );
}

export default function LecturerHomeScreen() {
  const demo = APP_CONFIG.useMockApi;
  const home = useHome(!demo);
  const owned = useClasses('', 0, false, !demo);
  const unread = useResource<number>('/notifications/unread', !demo);
  const queue = useResource<{ total: number; byClass: Record<string, number>; gradedByClass: Record<string, number> }>('/grading-queue?take=1', !demo);
  const user = useAuthStore((s) => s.user);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const classes = useMockDbStore((s) => s.classes);
  const leaveRequests = useMockDbStore((s) => s.leaveRequests);
  const assignments = useMockDbStore((s) => s.assignments);
  const notifications = useMockDbStore((s) => s.notifications);

  const [slowFinished, setSlowFinished] = useState(false);
  const { photo } = useProfilePhoto();

  useEffect(() => {
    if (!demo || scenario !== 'slow') return;
    const t = setTimeout(() => setSlowFinished(true), 900);
    return () => {
      clearTimeout(t);
      setSlowFinished(false);
    };
  }, [demo, scenario]);

  const loading = demo ? scenario === 'slow' && !slowFinished : home.isLoading;
  const lecturerId = user?.role === 'lecturer' ? user.id : 'lec-1';
  const activeClasses = demo ? classes.filter((c) => c.status === 'active' && c.lecturerId === lecturerId)
    : (owned.data ?? []).map((c) => ({ ...c, studentCount: c._count.enrollments }));
  const lecturerClassIds = new Set(activeClasses.map((c) => c.id));
  const isEmpty = demo ? scenario === 'empty' || !activeClasses.length : home.data?.classCount === 0;
  const pendingLeavesCount = demo ? leaveRequests.filter(
    (lv) => lv.status === 'pending' && lecturerClassIds.has(lv.classId),
  ).length : home.data?.pendingLeaves ?? '—';
  const unreadNotiCount = demo ? notifications.filter((n) => n.targetRole === 'lecturer' && !n.read).length
    : unread.data ?? 0;
  const lecturerAssignments = assignments.filter((a) => lecturerClassIds.has(a.classId));
  const pendingGradingCount = demo ? Math.max(
    12, lecturerAssignments.reduce((sum, a) => sum + (a.status === 'graded' ? 0 : a.submittedCount), 0),
  ) : queue.data?.total ?? '—';
  const timestamp = home.dataUpdatedAt;
  const time = (date: string) => new Date(date).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  const schedule = demo ? TODAY_SCHEDULE : (home.data?.meetings ?? []).map((m) => ({
    id: m.id, classId: m.classId, title: m.title, done: Date.parse(m.endsAt) <= timestamp,
    time: time(m.startsAt) + '–' + time(m.endsAt),
    detail: [m.class.room && (/^phòng /i.test(m.class.room) ? m.class.room : 'Phòng ' + m.class.room), m.agenda || m.class.name].filter(Boolean).join(' · '),
  }));
  const finished = demo ? (isEmpty ? 0 : 2) : schedule.filter((m) => m.done).length;
  const planned = demo ? (isEmpty ? 0 : 4) : schedule.length;
  const progress = planned ? Math.round((100 * finished) / planned) : 0;

  const lecturerFullName = user?.fullName ?? '';
  const nameWords = lecturerFullName.replace(/^(ThS\.|TS\.|PGS\.|GS\.|GV)\s*/i, '').trim().split(/\s+/);
  const lastName = nameWords[nameWords.length - 1] || 'Bảo';
  const greetingName = demo ? `thầy ${lastName}` : lecturerFullName;
  const avatarInitials = nameWords
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const recentClass = activeClasses[0];
  const graded = queue.data?.gradedByClass[recentClass?.id] ?? 0;
  const submitted = graded + (queue.data?.byClass[recentClass?.id] ?? 0);
  const gradedPercent = demo ? 70 : submitted ? Math.round(100 * graded / submitted) : null;

  return (
    <ScreenContainer className="flex-1 bg-white">
      <View className="flex-1 bg-[#f8fafc] relative">
        <ScrollView
          className="flex-1"
          style={{ marginBottom: !loading && !isEmpty ? 76 : 0 }}
          contentContainerStyle={{ paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Teacher Welcome Header + Surface Transition */}
          <View className="bg-white relative">
            <View className="absolute bottom-0 left-0 right-0 h-[44px] bg-[#f8fafc]" />

            <View className="px-5 pt-[16px] pb-[16px] flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[24px] font-bold text-[#0f172a] leading-[34px]">
                  Xin chào, {greetingName}!
                </Text>
                <Text className="font-sans text-[14px] text-[#0f172a] mt-1 leading-[20px]">
                  Một ngày dạy học thật ý nghĩa.
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                <Pressable
                  accessibilityLabel={`Thông báo (${unreadNotiCount})`}
                  onPress={() => router.push(ROUTES.SHARED.NOTIFICATIONS)}
                  onLongPress={() => router.push(ROUTES.LECTURER_TABS.PROFILE)}
                  className="w-[40px] h-[40px] rounded-full bg-[#dbeafe] items-center justify-center"
                >
                  {photo.data ? <Image source={{ uri: photo.data }} cachePolicy="none"
                    style={{ width: 40, height: 40, borderRadius: 20 }} /> :
                    <Text className="text-[13px] font-bold text-[#2563eb]">{avatarInitials}</Text>}
                  {unreadNotiCount > 0 && <View className="absolute top-0 right-0 w-2 h-2 rounded-full bg-primary" />}
                </Pressable>
              </View>
            </View>

            {/* Summary Inset Card (ELearning / Learning summary) */}
            <View className="px-5">
              <Pressable
                onPress={() => router.push(ROUTES.SHARED.CALENDAR)}
                className="bg-white rounded-[20px] px-[18px] pt-[18px] pb-[10px] min-h-[98px] justify-between"
                style={{
                  shadowColor: '#0f172a',
                  shadowOpacity: 0.05,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 2,
                }}
              >
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[12px] text-[#475569]">TIẾT DẠY HÔM NAY</Text>
                  <Text className="font-sans text-[12px] text-[#2563eb]">Lịch dạy →</Text>
                </View>

                <View className="flex-row items-baseline gap-1">
                  <Text className="text-[24px] font-bold text-[#0f172a] leading-[30px]">
                    {loading || home.error ? '—' : finished}
                  </Text>
                  <Text className="font-sans text-[12px] text-[#475569]">
                    {loading || home.error ? '/ — tiết' : planned ? '/ ' + planned + ' tiết' : 'tiết'}
                  </Text>
                </View>

                <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
                  <View
                    className="h-full rounded-full bg-[#2563eb]"
                    style={{ width: `${progress}%` }}
                  />
                </View>
              </Pressable>
            </View>
          </View>

          {/* Body Content */}
          {!demo && home.error ? <Result query={home}>{() => null}</Result> : loading ? (
            <View className="px-5 pt-5 gap-[18px]">
              <View className="flex-row items-center gap-2">
                <ActivityIndicator size={14} color={NetHocColors.primary} />
                <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">Đang tải trang chủ...</Text>
              </View>
              {[0, 1, 2, 3].map((n) => (
                <View key={n} className="bg-white rounded-[16px] p-5 gap-4 flex-row items-center">
                  <View className="w-14 h-14 rounded-[12px] bg-[#f1f5f9]" />
                  <View className="flex-1 gap-2">
                    <View className="w-4/5 h-3 rounded-full bg-[#e2e8f0]" />
                    <View className="h-2 rounded-full bg-[#f1f5f9]" />
                    <View className="w-1/2 h-2 rounded-full bg-[#f1f5f9]" />
                  </View>
                </View>
              ))}
            </View>
          ) : isEmpty ? (
            <View className="px-5 pt-5 gap-[22px]">
              <View className="h-[50px] bg-[#dbeafe] rounded-[12px]" />
              {/* Class Cover Hero */}
              <View className="h-[172px] rounded-[20px] overflow-hidden bg-[#dbeafe] relative">
                <Image
                  source={CLASS_COVER_IMG}
                  style={{ width: '100%', height: '100%', position: 'absolute' }}
                  contentFit="cover"
                />
                <View className="bg-[#dbeafe] w-[182px] h-full pl-5 pr-2 py-6 justify-between rounded-r-[20px]">
                  <View className="self-start bg-[#7dd3fc] px-2.5 py-1.5 rounded-full">
                    <Text className="text-[12px] font-bold text-[#0f172a]">
                      Bắt đầu cùng Nét Học
                    </Text>
                  </View>
                  <Text className="text-[24px] font-bold text-[#0f172a] leading-[30px]">
                    Lớp đầu tiên của bạn
                  </Text>
                </View>
              </View>

              {/* Empty state card */}
              <View className="bg-white rounded-[20px] p-6 items-center gap-3">
                <View className="w-11 h-11 rounded-[12px] bg-[#dbeafe] items-center justify-center">
                  <Book size={22} color={NetHocColors.primary} />
                </View>
                <Text className="text-[17px] font-bold text-[#0f172a] w-full leading-[22px]">
                  Sẵn sàng cho hành trình mới?
                </Text>
                <Text className="font-sans text-[14px] text-[#475569] leading-[20px] w-full">
                  Tạo lớp để mời sinh viên, chia sẻ bài học và theo dõi tiến bộ mỗi ngày.
                </Text>
                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
                  className="w-full h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
                >
                  <Text className="text-[14px] font-semibold text-white">Tạo lớp đầu tiên</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View className="px-5 pt-5 gap-[18px]">
              {/* Pending Tasks Banners */}
              <View className="gap-2">
                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_TABS.GRADING)}
                  className="bg-[#dbeafe] h-[48px] rounded-[12px] pl-[14px] pr-[14px] flex-row items-center gap-[10px]"
                >
                  <Image source={PENCIL_BLUE_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
                  <Text className="flex-1 text-[14px] font-bold text-[#0f172a]">
                    bài chờ chấm
                  </Text>
                  <View className="bg-white min-w-[44px] h-[40px] px-1 rounded-full items-center justify-center">
                    <Text className="text-[16px] font-bold text-[#2563eb]">
                      {pendingGradingCount} →
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_CLASS.LEAVE_APPROVALS)}
                  className="bg-[#dbeafe] h-[48px] rounded-[12px] pl-[14px] pr-[14px] flex-row items-center gap-[10px]"
                >
                  <Image source={CALENDAR_BLUE_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
                  <Text className="flex-1 text-[14px] font-bold text-[#0f172a]">
                    đơn xin nghỉ chờ duyệt
                  </Text>
                  <View className="bg-white min-w-[44px] h-[40px] px-1 rounded-full items-center justify-center">
                    <Text className="text-[16px] font-bold text-[#2563eb]">
                      {pendingLeavesCount} →
                    </Text>
                  </View>
                </Pressable>
              </View>

              {/* Daily Teaching Plan */}
              <View className="gap-3">
                <Text className="leading-[23px] text-[19px] font-bold text-[#0f172a]">Lịch dạy hôm nay</Text>

                {!schedule.length && <Text className="font-sans text-[13px] text-ink-secondary">Hôm nay chưa có buổi học.</Text>}
                {schedule.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.LECTURER_CLASS.DETAIL,
                        params: { id: item.classId },
                      })
                    }
                    className="bg-white rounded-[20px] p-3 gap-2"
                  >
                    <View className="flex-row items-center gap-3 min-h-[44px]">
                      <ProgressRing progress={item.done ? 0.5 : 0.25} />
                      <Text
                        className="font-sans flex-1 text-[14px] text-[#0f172a]"
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text className="font-sans text-[12px] text-[#475569]">{item.time}</Text>
                    </View>
                    <Text className="font-sans text-[12px] text-[#475569] leading-[17px]">{item.detail}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Recent Classes */}
              {recentClass && (
                <View className="gap-2.5">
                  <View className="flex-row items-center justify-between h-[44px]">
                    <Text className="text-[19px] font-bold text-[#0f172a]">Lớp gần đây</Text>
                    <Pressable onPress={() => router.push(ROUTES.LECTURER_TABS.CLASSES)}>
                      <Text className="text-[14px] font-semibold text-[#2563eb]">Tất cả →</Text>
                    </Pressable>
                  </View>

                  <View className="gap-2">
                    <View className="bg-white rounded-[20px] p-[18px] h-[160px] flex-row items-center gap-3">
                      <View className="flex-1 h-full justify-between">
                        <Text
                          className="text-[17px] font-bold text-[#0f172a] leading-[22px]"
                          numberOfLines={2}
                        >
                          {courseTitle(recentClass)}
                        </Text>
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: ROUTES.LECTURER_CLASS.DETAIL,
                              params: { id: recentClass.id },
                            })
                          }
                          className="bg-[#2563eb] h-[44px] rounded-full items-center justify-center px-3"
                        >
                          <Text className="text-[14px] font-semibold text-white">Vào lớp →</Text>
                        </Pressable>
                      </View>

                      <ClassCover coverId={"coverId" in recentClass ? recentClass.coverId : null}
                        source={CLASS_COVER_IMG}
                        style={{ flex: 1, height: 124, borderRadius: 12 }}
                        contentFit="cover"
                      />
                    </View>

                    <Text className="font-sans text-[12px] text-[#475569]">
                      {recentClass.studentCount} sinh viên
                    </Text>

                    {gradedPercent !== null && <View className="gap-1.5">
                      <Text className="font-sans text-[12px] text-[#475569]">Đã chấm {gradedPercent}%</Text>
                      <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
                        <View className="h-full rounded-full bg-[#2563eb]" style={{ width: `${gradedPercent}%` }} />
                      </View>
                    </View>}
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* FAB + Create class */}
        {!loading && !isEmpty && (
          <Pressable
            onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
            accessibilityLabel="Tạo lớp học"
            className="absolute right-5 bottom-3 w-[52px] h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
            style={{
              shadowColor: '#2563eb',
              shadowOpacity: 0.28,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 5,
            }}
          >
            <Text className="font-sans text-[26px] text-white leading-[28px]">+</Text>
          </Pressable>
        )}
      </View>
    </ScreenContainer>
  );
}
