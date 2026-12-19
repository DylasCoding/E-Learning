import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BookOpen, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Badge, Card, EmptyState, SkeletonCard } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useDevScenarioStore } from '@/store';

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/**
 * F013 — Trang chủ sinh viên khớp từng chi tiết Figma node 759:18382
 */
export default function StudentHomeScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);
  const assignments = useMockDbStore((s) => s.assignments);
  const lessons = useMockDbStore((s) => s.lessons);
  const calendarEvents = useMockDbStore((s) => s.calendarEvents);
  const users = useMockDbStore((s) => s.users);

  const joinedClasses = classes.filter(
    (c) => c.status === 'active' && c.enrollmentStatus === 'joined'
  );
  const joinedClassIds = new Set(joinedClasses.map((c) => c.id));
  const latestAnnouncement = announcements.find((a) => joinedClassIds.has(a.classId));
  const latestAnnouncementClass = joinedClasses.find((c) => c.id === latestAnnouncement?.classId);
  const upcomingAssignment = assignments.find(
    (a) => joinedClassIds.has(a.classId) && a.status === 'todo'
  );
  const primaryClass = joinedClasses[0];

  const firstName = (user?.fullName ?? 'Nguyễn Minh Anh').split(' ').slice(-2).join(' ');
  const profile = users.find((u) => u.id === user?.id);
  const learnedMinutes = profile?.learnedTodayMinutes ?? 0;
  const goalMinutes = profile?.dailyGoalMinutes ?? 60;

  // Today's date and schedule in Vietnam time (UTC+7).
  const [renderedAt] = useState(() => Date.now());
  const today = new Date(renderedAt + 7 * 3600_000);
  const [day, month, year] = [today.getUTCDate(), today.getUTCMonth() + 1, today.getUTCFullYear()];
  const todayLabel = `${WEEKDAYS[today.getUTCDay()]} · ${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  const nowTime = `${String(today.getUTCHours()).padStart(2, '0')}:${String(today.getUTCMinutes()).padStart(2, '0')}`;
  const todaysEvents = calendarEvents
    .filter((e) => e.day === day && e.month === month && e.year === year && joinedClassIds.has(e.classId))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const nextEvent = todaysEvents.find((e) => e.endTime > nowTime) ?? todaysEvents.at(-1);
  const eventClass = joinedClasses.find((c) => c.id === nextEvent?.classId);
  const eventBadge = !nextEvent
    ? ''
    : nextEvent.endTime <= nowTime
      ? 'Đã kết thúc'
      : nextEvent.startTime <= nowTime
        ? 'Đang diễn ra'
        : 'Sắp diễn ra';

  // Resume the lesson in progress, else the next one not yet completed.
  const myLessons = lessons.filter((l) => joinedClassIds.has(l.classId) && l.status !== 'locked');
  const resumeLesson =
    myLessons.find((l) => l.status === 'in_progress') ?? myLessons.find((l) => l.status === 'unlocked');
  const resumeRoute =
    resumeLesson?.type === 'reading'
      ? ROUTES.STUDENT_LESSONS.READING
      : resumeLesson?.type === 'pdf'
        ? ROUTES.STUDENT_LESSONS.PDF
        : ROUTES.STUDENT_LESSONS.VIDEO;
  const progressPct = Math.round((learnedMinutes / goalMinutes) * 100);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Blue Hero Header matching Figma F013 */}
        <View
          className="bg-primary pb-16"
          style={{ paddingTop: Math.max(insets.top, 14) }}>
          <View className="flex-row items-center justify-between px-5 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-[24px] font-bold text-white" numberOfLines={1}>
                Xin chào, {firstName}!
              </Text>
              <Text className="mt-0.5 text-[14px] text-white/90">
                Mỗi ngày, tiến xa hơn cùng Nét Học.
              </Text>
            </View>

            <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.PROFILE)}>
              <Avatar name={user?.fullName ?? 'Minh Anh'} size="md" />
            </Pressable>
          </View>
        </View>

        {/* Overlapping White Learning Summary Card */}
        <View className="-mt-11 px-5">
          <View
            className="gap-2 rounded-[20px] bg-surface p-[18px]"
            style={{
              shadowColor: '#0f172a',
              shadowOpacity: 0.06,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 3,
            }}>
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-medium tracking-[0.3px] text-ink-secondary">
                THỜI GIAN HỌC HÔM NAY
              </Text>
              <Pressable onPress={() => router.push(ROUTES.STUDENT_GRADES.PROGRESS)}>
                <Text className="text-[12px] font-medium text-primary">Mục tiêu của bạn</Text>
              </Pressable>
            </View>

            <View className="flex-row items-baseline gap-1">
              <Text className="text-[24px] font-bold text-ink-primary">{learnedMinutes} phút</Text>
              <Text className="text-[12px] text-ink-secondary">/ {goalMinutes} phút</Text>
            </View>

            <View className="h-[6px] w-full overflow-hidden rounded-full bg-border">
              <View
                className="h-full rounded-full bg-primary"
                style={{ width: `${progressPct}%` }}
              />
            </View>
          </View>
        </View>

        <View className="mt-4 gap-5 px-5">
          <Text className="text-[13px] text-ink-secondary">{todayLabel}</Text>

          {scenario === 'slow' ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : scenario === 'empty' || joinedClasses.length === 0 ? (
            <Card bordered={false} className="py-4">
              <EmptyState
                icon={<BookOpen size={28} color={NetHocColors.primary} />}
                title="Bạn chưa tham gia lớp học nào"
                description="Nhập mã lớp 6 ký tự hoặc quét mã QR do giảng viên cung cấp để bắt đầu học."
                actionLabel="+ Tham gia lớp"
                onAction={() => router.push(ROUTES.STUDENT_CLASS.JOIN)}
              />
            </Card>
          ) : (
            <>
              {/* Section 1: Lịch học hôm nay (exact Figma F013 card) */}
              <View className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[18px] font-bold text-ink-primary">Lịch học hôm nay</Text>
                  <Pressable onPress={() => router.push(ROUTES.SHARED.CALENDAR_WEEK)}>
                    <Text className="text-[12px] font-semibold text-primary">Xem lịch →</Text>
                  </Pressable>
                </View>

                {!nextEvent ? (
                  <View className="rounded-[18px] bg-surface p-4">
                    <Text className="text-[14px] text-ink-secondary">Hôm nay bạn không có buổi học nào.</Text>
                  </View>
                ) : (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_CLASS.SESSION,
                      params: { id: nextEvent.id },
                    })
                  }
                  className="gap-3 rounded-[18px] bg-surface p-4 active:opacity-90">
                  <Badge label={`${nextEvent.startTime} – ${nextEvent.endTime} · ${eventBadge}`} tone="primary" />

                  <View className="flex-row items-center gap-3">
                    <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                      <Image
                        source={require('@/assets/figma/icon-video-gray.svg')}
                        style={{ width: 22, height: 22 }}
                        contentFit="contain"
                      />
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text className="text-[15px] font-bold text-ink-primary">{nextEvent.title}</Text>
                      <Text className="text-[13px] text-ink-secondary">
                        {eventClass?.name ?? nextEvent.classLabel}
                        {nextEvent.location ? ` · ${nextEvent.location}` : ''}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={NetHocColors.primary} />
                  </View>

                  <Text className="text-[12px] font-medium text-ink-secondary">
                    {eventClass?.lecturerName ?? primaryClass?.lecturerName} · Xem chi tiết buổi học →
                  </Text>
                </Pressable>
                )}
              </View>

              {/* Section 2: Bài tập sắp đến hạn (exact Figma F013 card) */}
              <View className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[18px] font-bold text-ink-primary">
                    Bài tập sắp đến hạn
                  </Text>
                  <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.ASSIGNMENTS)}>
                    <Text className="text-[12px] font-semibold text-primary">Tất cả →</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_ASSIGNMENTS.ESSAY_DETAIL,
                      params: { id: upcomingAssignment?.id ?? 'asg-1' },
                    })
                  }
                  className="gap-3 rounded-[18px] bg-surface p-4 active:opacity-90">
                  <View className="flex-row items-center gap-3">
                    <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                      <Image
                        source={require('@/assets/figma/icon-pencil-gray.svg')}
                        style={{ width: 20, height: 20 }}
                        contentFit="contain"
                      />
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text className="text-[15px] font-bold text-ink-primary" numberOfLines={2}>
                        {upcomingAssignment?.title ??
                          'Bài tập 03: Thiết kế luồng Onboarding & Đăng nhập'}
                      </Text>
                      <Text className="text-[13px] text-ink-secondary">
                        {upcomingAssignment?.className ?? 'Thiết kế giao diện UX01'}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={NetHocColors.primary} />
                  </View>

                  <Badge
                    label={`Hạn ${upcomingAssignment?.dueDateLabel ?? '23:59 · 14/10/2026'}`}
                    tone="warning"
                  />
                </Pressable>
              </View>

              {/* Section 3: Tiếp tục học (exact Figma F013 horizontal card with real photo thumb) */}
              {resumeLesson ? (
              <View className="gap-3">
                <Text className="text-[18px] font-bold text-ink-primary">Tiếp tục học</Text>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: resumeRoute,
                      params: { id: resumeLesson.id },
                    })
                  }
                  className="flex-row items-center gap-3.5 rounded-[18px] bg-surface p-4 active:opacity-90">
                  <View className="flex-1 gap-1.5">
                    <Text className="text-[15px] font-bold text-ink-primary" numberOfLines={2}>
                      {String(resumeLesson.order).padStart(2, '0')}. {resumeLesson.title}
                    </Text>
                    <Text className="text-[12px] text-ink-secondary">
                      {resumeLesson.status === 'in_progress' ? 'Đang học' : 'Bài tiếp theo'} ·{' '}
                      {joinedClasses.find((c) => c.id === resumeLesson.classId)?.name}
                    </Text>
                    <Text className="pt-1 text-[13px] font-semibold text-primary">Học tiếp →</Text>
                  </View>
                  <Image
                    source={require('@/assets/figma/lesson-thumb.png')}
                    style={{ width: 108, height: 74, borderRadius: 12 }}
                    contentFit="cover"
                  />
                </Pressable>
              </View>
              ) : null}

              {/* Section 4: Mới từ lớp học */}
              {latestAnnouncement ? (
                <View className="gap-3">
                  <Text className="text-[18px] font-bold text-ink-primary">Mới từ lớp học</Text>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_CLASS.ANNOUNCEMENT,
                        params: { id: latestAnnouncement.id },
                      })
                    }
                    className="gap-2 rounded-[18px] bg-surface p-4 active:opacity-90">
                    <Text className="text-[15px] font-bold text-ink-primary">
                      {latestAnnouncement.title}
                    </Text>
                    <Text className="text-[13px] text-ink-secondary">
                      {latestAnnouncement.authorName} ·{' '}
                      {latestAnnouncementClass?.name ?? 'Thiết kế giao diện UX01'}
                    </Text>
                    <Text className="text-[12px] font-semibold text-primary">
                      {latestAnnouncement.createdAt} · {latestAnnouncement.comments.length} bình luận · Xem lớp →
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
