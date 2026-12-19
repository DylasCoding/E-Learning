import { Image } from 'expo-image';
import { router } from 'expo-router';
import { GraduationCap, Sparkles, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Skeleton } from '@/components/ui/Skeleton';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { useGradingQueue } from '@/features/live/lecturer';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useDevScenarioStore } from '@/store';

const CLASS_COVER_IMG = require('../../../../assets/figma/lecturer-class-cover.png');
const BELL_ICON = require('../../../../assets/figma/icon-bell.svg');
const PENCIL_BLUE_ICON = require('../../../../assets/figma/tab-pencil-blue.svg');
const CALENDAR_BLUE_ICON = require('../../../../assets/figma/icon-calendar-blue.svg');

const FIXTURE_SCHEDULE = [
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
  const user = useAuthStore((s) => s.user);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const classes = useMockDbStore((s) => s.classes);
  const leaveRequests = useMockDbStore((s) => s.leaveRequests);
  const assignments = useMockDbStore((s) => s.assignments);
  const notifications = useMockDbStore((s) => s.notifications);
  const calendarEvents = useMockDbStore((s) => s.calendarEvents);
  const live = !APP_CONFIG.useMockApi;
  const { data: gradingQueue } = useGradingQueue();
  const [renderedAt] = useState(() => Date.now());

  const [slowFinished, setSlowFinished] = useState(false);
  const [welcomeToastVisible, setWelcomeToastVisible] = useState(true);

  useEffect(() => {
    if (scenario !== 'slow') return;
    const t = setTimeout(() => setSlowFinished(true), 900);
    return () => {
      clearTimeout(t);
      setSlowFinished(false);
    };
  }, [scenario]);

  const loading = scenario === 'slow' && !slowFinished;

  const lecturerId = user?.role === 'lecturer' ? user.id : 'lec-1';
  const activeClasses = classes.filter(
    (c) => c.status === 'active' && c.lecturerId === lecturerId
  );
  const lecturerClassIds = new Set(activeClasses.map((c) => c.id));
  const isEmpty = scenario === 'empty' || activeClasses.length === 0;
  const pendingLeavesCount = leaveRequests.filter(
    (lv) => lv.status === 'pending' && lecturerClassIds.has(lv.classId)
  ).length;
  const unreadNotiCount = notifications.filter(
    (n) => n.targetRole === 'lecturer' && !n.read
  ).length;
  const lecturerAssignments = assignments.filter((a) => lecturerClassIds.has(a.classId));
  const pendingGradingCount = live
    ? gradingQueue.length
    : Math.max(
        12,
        lecturerAssignments.reduce((sum, a) => sum + (a.status === 'graded' ? 0 : a.submittedCount), 0)
      );

  // Today's meetings in Vietnam time, from the synced calendar.
  const today = new Date(renderedAt + 7 * 3600_000);
  const nowTime = `${String(today.getUTCHours()).padStart(2, '0')}:${String(today.getUTCMinutes()).padStart(2, '0')}`;
  const TODAY_SCHEDULE = live
    ? calendarEvents
        .filter(
          (e) =>
            lecturerClassIds.has(e.classId) &&
            e.day === today.getUTCDate() &&
            e.month === today.getUTCMonth() + 1 &&
            e.year === today.getUTCFullYear()
        )
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((e) => ({
          id: e.id,
          classId: e.classId,
          title: `${classes.find((c) => c.id === e.classId)?.name ?? e.classLabel} · ${e.classCode}`,
          time: `${e.startTime}–${e.endTime}`,
          detail: [e.location, e.title].filter(Boolean).join(' · '),
          done: e.endTime <= nowTime,
        }))
    : FIXTURE_SCHEDULE;
  const doneSessions = TODAY_SCHEDULE.filter((s) => s.done).length;
  const totalSessions = TODAY_SCHEDULE.length;

  const lecturerFullName = user?.role === 'lecturer' ? user.fullName : 'ThS. Trần Quốc Bảo';
  const nameWords = lecturerFullName.replace(/^(ThS\.|TS\.|PGS\.|GS\.|GV)\s*/i, '').trim().split(/\s+/);
  const lastName = nameWords[nameWords.length - 1] || 'Bảo';
  const greetingName = `thầy ${lastName}`;
  const avatarInitials = nameWords
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const recentClass = activeClasses[0];
  // Share of the recent class's submissions that already have a grade.
  const recentPending = gradingQueue.filter((q) => q.classId === recentClass?.id).length;
  const recentSubmitted = lecturerAssignments
    .filter((a) => a.classId === recentClass?.id && a.type === 'essay')
    .reduce((n, a) => n + a.submittedCount, 0);
  const gradedPct = live
    ? recentSubmitted
      ? Math.round(((recentSubmitted - recentPending) / recentSubmitted) * 100)
      : 0
    : 70;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <View className="flex-1 bg-[#f8fafc] relative">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 112 }}
          showsVerticalScrollIndicator={false}
        >
          {/* F051 Empty welcome toast overlay */}
          {isEmpty && welcomeToastVisible && (
            <View className="px-5 pt-3 bg-white">
              <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 flex-row items-start gap-3">
                <View className="w-11 h-11 rounded-[12px] bg-[#dbeafe] items-center justify-center">
                  <Sparkles size={22} color={NetHocColors.primary} />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-[14px] font-semibold text-[#2563eb]">
                    Chào mừng {greetingName} đến với Nét Học!
                  </Text>
                  <Text className="text-[13px] text-[#475569] leading-[18px]">
                    Tạo lớp đầu tiên để bắt đầu hành trình dạy học.
                  </Text>
                </View>
                <Pressable onPress={() => setWelcomeToastVisible(false)} hitSlop={8}>
                  <X size={16} color={NetHocColors.textSecondary} />
                </Pressable>
              </View>
            </View>
          )}

          {/* Teacher Welcome Header + Surface Transition */}
          <View className="bg-white relative">
            <View className="absolute bottom-0 left-0 right-0 h-[44px] bg-[#f8fafc]" />

            <View className="px-5 pt-3 pb-4 flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[24px] font-bold text-[#0f172a] leading-[32px]">
                  Xin chào, {greetingName}!
                </Text>
                <Text className="text-[14px] text-[#0f172a] mt-0.5">
                  Một ngày dạy học thật ý nghĩa.
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => router.push(ROUTES.SHARED.NOTIFICATIONS)}
                  className="w-10 h-10 rounded-full items-center justify-center relative"
                >
                  <Image source={BELL_ICON} style={{ width: 22, height: 22 }} contentFit="contain" />
                  {unreadNotiCount > 0 && (
                    <View className="w-2 h-2 rounded-full bg-[#2563eb] absolute top-2 right-2" />
                  )}
                </Pressable>
                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_TABS.PROFILE)}
                  className="w-[38px] h-[38px] rounded-full bg-[#dbeafe] border border-[#bfdbfe] items-center justify-center"
                >
                  <Text className="text-[13px] font-bold text-[#2563eb]">
                    {avatarInitials}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Summary Inset Card (ELearning / Learning summary) */}
            <View className="px-5">
              <Pressable
                onPress={() => router.push(ROUTES.SHARED.CALENDAR)}
                className="bg-white rounded-[20px] p-[18px] h-[100px] justify-between"
                style={{
                  shadowColor: '#0f172a',
                  shadowOpacity: 0.05,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 2,
                }}
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-[12px] text-[#475569]">TIẾT DẠY HÔM NAY</Text>
                  <Text className="text-[12px] text-[#2563eb]">Lịch dạy →</Text>
                </View>

                <View className="flex-row items-baseline gap-1">
                  <Text className="text-[24px] font-bold text-[#0f172a] leading-[30px]">
                    {isEmpty ? '0' : live ? doneSessions : '2'}
                  </Text>
                  <Text className="text-[12px] text-[#475569]">
                    {isEmpty ? 'tiết' : live ? `/ ${totalSessions} buổi` : '/ 4 tiết'}
                  </Text>
                </View>

                <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
                  <View
                    className="h-full rounded-full bg-[#2563eb]"
                    style={{
                      width: isEmpty
                        ? '0%'
                        : live
                          ? `${totalSessions ? Math.round((doneSessions / totalSessions) * 100) : 0}%`
                          : '50%',
                    }}
                  />
                </View>
              </Pressable>
            </View>
          </View>

          {/* Body Content */}
          {loading ? (
            <View className="px-5 pt-5 gap-4">
              <Skeleton className="h-12 w-full rounded-[12px]" />
              <Skeleton className="h-12 w-full rounded-[12px]" />
              <Skeleton className="h-24 w-full rounded-[20px]" />
              <Skeleton className="h-40 w-full rounded-[20px]" />
            </View>
          ) : isEmpty ? (
            <View className="px-5 pt-5 gap-[22px]">
              {/* Class Cover Hero */}
              <View className="h-[172px] rounded-[20px] overflow-hidden bg-[#dbeafe] relative">
                <Image
                  source={CLASS_COVER_IMG}
                  style={{ width: '100%', height: '100%', position: 'absolute' }}
                  contentFit="cover"
                />
                <View className="bg-[#dbeafe] w-[188px] h-full pl-5 pr-3 py-6 justify-between rounded-r-[20px]">
                  <View className="self-start bg-[#7dd3fc] px-3 py-1.5 rounded-full">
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
                  <GraduationCap size={22} color={NetHocColors.primary} />
                </View>
                <Text className="text-[17px] font-bold text-[#0f172a] w-full text-center">
                  Sẵn sàng cho hành trình mới?
                </Text>
                <Text className="text-[14px] text-[#475569] leading-[20px] w-full text-center">
                  Tạo lớp để mời sinh viên, chia sẻ bài học và theo dõi tiến bộ mỗi ngày.
                </Text>
                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
                  className="w-full h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center mt-1"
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
                  className="bg-[#dbeafe] h-[48px] rounded-[12px] pl-[14px] pr-1 flex-row items-center gap-[10px]"
                >
                  <Image source={PENCIL_BLUE_ICON} style={{ width: 22, height: 22 }} contentFit="contain" />
                  <Text className="flex-1 text-[14px] font-bold text-[#0f172a]">
                    bài chờ chấm
                  </Text>
                  <View className="bg-white min-w-[44px] h-[40px] px-2.5 rounded-full items-center justify-center">
                    <Text className="text-[16px] font-bold text-[#2563eb]">
                      {pendingGradingCount} →
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_CLASS.LEAVE_APPROVALS)}
                  className="bg-[#dbeafe] h-[48px] rounded-[12px] pl-[14px] pr-1 flex-row items-center gap-[10px]"
                >
                  <Image source={CALENDAR_BLUE_ICON} style={{ width: 22, height: 22 }} contentFit="contain" />
                  <Text className="flex-1 text-[14px] font-bold text-[#0f172a]">
                    đơn xin nghỉ chờ duyệt
                  </Text>
                  <View className="bg-white min-w-[44px] h-[40px] px-2.5 rounded-full items-center justify-center">
                    <Text className="text-[16px] font-bold text-[#2563eb]">
                      {pendingLeavesCount} →
                    </Text>
                  </View>
                </Pressable>
              </View>

              {/* Daily Teaching Plan */}
              <View className="gap-3">
                <Text className="text-[19px] font-bold text-[#0f172a]">Lịch dạy hôm nay</Text>

                {TODAY_SCHEDULE.length === 0 ? (
                  <View className="rounded-[20px] bg-white p-4">
                    <Text className="text-[13px] text-[#475569]">Hôm nay không có buổi dạy nào.</Text>
                  </View>
                ) : null}
                {TODAY_SCHEDULE.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.LECTURER_CLASS.DETAIL,
                        params: { id: item.classId },
                      })
                    }
                    className="bg-white rounded-[20px] p-3 gap-1.5"
                  >
                    <View className="flex-row items-center gap-3 min-h-[36px]">
                      <ProgressRing progress={item.done ? 0.5 : 0.25} />
                      <Text
                        className="flex-1 text-[14px] text-[#0f172a]"
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text className="text-[12px] text-[#475569]">{item.time}</Text>
                    </View>
                    <Text className="text-[12px] text-[#475569]">{item.detail}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Recent Classes */}
              {recentClass && (
                <View className="gap-2.5">
                  <View className="flex-row items-center justify-between h-[36px]">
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
                          {recentClass.code} – {recentClass.name}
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

                      <Image
                        source={CLASS_COVER_IMG}
                        style={{ flex: 1, height: 124, borderRadius: 12 }}
                        contentFit="cover"
                      />
                    </View>

                    <Text className="text-[12px] text-[#475569]">
                      {recentClass.studentCount} sinh viên
                    </Text>

                    <View className="gap-1.5">
                      <Text className="text-[12px] text-[#475569]">Đã chấm {gradedPct}%</Text>
                      <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
                        <View className="h-full rounded-full bg-[#2563eb]" style={{ width: `${gradedPct}%` }} />
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* FAB + Create class */}
        {!isEmpty && (
          <Pressable
            onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
            className="absolute right-5 bottom-5 w-[52px] h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
            style={{
              shadowColor: '#2563eb',
              shadowOpacity: 0.28,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 5,
            }}
          >
            <Text className="text-[26px] text-white leading-[28px]">+</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
