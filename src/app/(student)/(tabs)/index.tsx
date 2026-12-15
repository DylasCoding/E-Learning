import { useProfilePhoto } from '@/features/profile/useProfilePhoto';
import { useHome } from '@/features/classes/services';
import { Result } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronRight, X } from 'lucide-react-native';
import { useState } from 'react';
import { ScreenContainer } from '@/components/layout';
import { ClassLoading, EmptyClassCard } from '@/features/classes/components/StudentBoard';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Badge } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useDevScenarioStore } from '@/store';

/**
 * F013 — Trang chủ sinh viên khớp từng chi tiết Figma node 759:18382
 */
export default function StudentHomeScreen() {
  const demo = APP_CONFIG.useMockApi;
  const home = useHome(!demo);
  const { photo } = useProfilePhoto();
  const now = home.dataUpdatedAt;
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);
  const assignments = useMockDbStore((s) => s.assignments);

  const joinedClasses = classes.filter(
    (c) => c.status === 'active' && c.enrollmentStatus === 'joined',
  );
  const joinedClassIds = new Set(joinedClasses.map((c) => c.id));
  const latestAnnouncement = announcements.find((a) => joinedClassIds.has(a.classId));
  const latestAnnouncementClass = joinedClasses.find((c) => c.id === latestAnnouncement?.classId);
  const upcomingAssignment = assignments.find(
    (a) => joinedClassIds.has(a.classId) && a.status === 'todo',
  );
  const primaryClass = joinedClasses[0];

  const firstName = (user?.fullName ?? (demo ? 'Nguyễn Minh Anh' : ''))
    .split(' ')
    .slice(-2)
    .join(' ');
  const learnedMinutes = demo ? '38 phút' : '—';
  const goalMinutes = demo ? 60 : undefined;
  const progressPct = demo ? 63 : 0;
  const day = new Date().toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  const today =
    home.data?.meetings.find((m) => Date.parse(m.endsAt) > now) ?? home.data?.meetings.at(-1);
  const work = home.data?.assignment;
  const resume = home.data?.progress;
  const announcement = home.data?.announcement;
  const when = (value: string) =>
    new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const time = (value: string) =>
    new Date(value).toLocaleTimeString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
    });

  const [tip, showTip] = useState(true);
  const join = () => router.push(ROUTES.STUDENT_CLASS.JOIN);
  const loading = demo ? scenario === 'slow' : home.isLoading;
  const empty = demo
    ? scenario === 'empty' || joinedClasses.length === 0
    : home.data?.classCount === 0;
  if (loading || empty || (!demo && home.error))
    return (
      <ScreenContainer>
        <StatusBar style="dark" />
        <View className="h-[56px] flex-row items-center gap-[10px] px-5">
          <View className="h-7 w-7 items-center justify-center rounded-lg bg-primary">
            <Image
              source={require('@/assets/figma/brand-book-white.svg')}
              style={{ width: 24, height: 24 }}
            />
          </View>
          <Text className="flex-1 text-[14px] font-bold text-primary">NÉT HỌC</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thông báo"
            hitSlop={10}
            onPress={() => router.push(ROUTES.SHARED.NOTIFICATIONS)}
          >
            <Image
              source={require('@/assets/figma/icon-bell.svg')}
              style={{ width: 24, height: 24 }}
            />
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 16,
            gap: 20,
            paddingBottom: 32,
          }}
        >
          <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">
            Xin chào, {firstName}!
          </Text>
          {loading ? (
            <ClassLoading title="Đang tải lịch học của bạn" />
          ) : !demo && home.error ? (
            <Result query={home}>{() => null}</Result>
          ) : (
            <>
              <Text className="text-[14px] leading-5 text-ink-secondary">
                Hành trình học tập bắt đầu từ lớp đầu tiên.
              </Text>
              {tip && (
                <View className="flex-row items-start gap-3 rounded-xl border border-border bg-surface p-[15px]">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
                    <Image
                      source={require('@/assets/figma/tab-class-active.svg')}
                      style={{ width: 24, height: 24 }}
                    />
                  </View>
                  <Pressable className="flex-1 gap-1" onPress={join}>
                    <Text className="text-[14px] font-semibold leading-5 text-primary">
                      Bắt đầu ngay hôm nay
                    </Text>
                    <Text className="text-[13px] leading-[18px] text-ink-secondary">
                      Nhập mã lớp từ giảng viên để tham gia lớp học đầu tiên.
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Đóng hướng dẫn"
                    hitSlop={10}
                    onPress={() => showTip(false)}
                  >
                    <X size={16} color={NetHocColors.primary} />
                  </Pressable>
                </View>
              )}
              <View className="pb-12">
                <EmptyClassCard
                  title="Bạn chưa tham gia lớp nào"
                  action="+ Tham gia lớp"
                  open={join}
                  body="Nhập mã 6 ký tự hoặc quét mã QR mà giảng viên gửi để xem lịch học, bài giảng và thông báo của lớp."
                />
              </View>
              <Pressable onPress={join} className="gap-3 rounded-[20px] bg-primary-soft p-4">
                <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                  Đã có mã lớp?
                </Text>
                <Text className="text-[14px] text-primary">Nhập mã hoặc quét mã QR →</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </ScreenContainer>
    );

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* Blue Hero Header matching Figma F013 */}
        <View
          className="bg-primary pb-[56px]"
          style={{ paddingTop: Math.max(insets.top, Platform.OS === 'web' ? 44 : 14) }}
        >
          <View className="flex-row items-center min-h-[88px] justify-between px-5 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-[24px] font-bold text-white" numberOfLines={1}>
                Xin chào, {firstName}!
              </Text>
              <Text className="mt-0.5 text-[14px] text-white/90">
                Mỗi ngày, tiến xa hơn cùng Nét Học.
              </Text>
            </View>

            <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.PROFILE)}>
              <Avatar name={user?.fullName ?? ''} uri={photo.data ?? undefined} size="md" />
            </Pressable>
          </View>
        </View>

        {/* Overlapping White Learning Summary Card */}
        <View className="-mt-[56px] px-5">
          <View
            className="min-h-[100px] justify-between gap-[6px] rounded-[20px] bg-surface px-[18px] py-3"
            style={{
              shadowColor: '#0f172a',
              shadowOpacity: 0.06,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 3,
            }}
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-medium tracking-[0.3px] text-ink-secondary">
                THỜI GIAN HỌC HÔM NAY
              </Text>
              <Pressable onPress={() => router.push(ROUTES.STUDENT_GRADES.PROGRESS)}>
                <Text className="text-[12px] font-medium text-primary">Mục tiêu của bạn</Text>
              </Pressable>
            </View>

            <View className="flex-row items-baseline gap-1">
              <Text className="text-[24px] font-bold text-ink-primary">{learnedMinutes}</Text>
              <Text className="text-[12px] text-ink-secondary">
                {goalMinutes ? '/ ' + goalMinutes + ' phút' : 'Chưa có số liệu'}
              </Text>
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
          <Text className="text-[12px] leading-[17px] text-ink-secondary">
            {demo ? 'Thứ Tư · 14/10/2026' : day}
          </Text>

          {/* Section 1: Lịch học hôm nay (exact Figma F013 card) */}
          <View className="gap-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
                Lịch học hôm nay
              </Text>
              <Pressable onPress={() => router.push(ROUTES.SHARED.CALENDAR_WEEK)}>
                <Text className="text-[12px] font-semibold text-primary">Xem lịch →</Text>
              </Pressable>
            </View>

            {demo || today ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: ROUTES.STUDENT_CLASS.SESSION,
                    params: { id: demo ? 'ses-today' : today!.id },
                  })
                }
                className="min-h-[139px] justify-between gap-3 rounded-[20px] bg-surface p-4 active:opacity-90"
              >
                <Badge
                  label={
                    demo
                      ? '18:00 – 19:30 · Sắp diễn ra'
                      : time(today!.startsAt) +
                        ' – ' +
                        time(today!.endsAt) +
                        (Date.parse(today!.startsAt) > now
                          ? ' · Sắp diễn ra'
                          : Date.parse(today!.endsAt) <= now
                            ? ' · Đã kết thúc'
                            : ' · Đang diễn ra')
                  }
                  tone="primary"
                />

                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-primary-soft">
                    <Image
                      source={require('@/assets/figma/icon-video-gray.svg')}
                      style={{ width: 22, height: 22 }}
                      contentFit="contain"
                    />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                      {demo ? 'Tư duy thiết kế & Component Variants' : today!.title}
                    </Text>
                    <Text className="text-[12px] leading-[17px] text-ink-secondary">
                      {demo
                        ? (primaryClass?.name ?? 'Thiết kế giao diện UX01') + ' · Trực tuyến'
                        : [today!.class.name, today!.class.room].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={NetHocColors.primary} />
                </View>

                <Text className="text-[12px] font-medium text-ink-secondary">
                  {demo
                    ? (primaryClass?.lecturerName ?? 'ThS. Trần Quốc Bảo')
                    : 'GV ' + today!.class.lecturer.fullName}{' '}
                  · Xem chi tiết buổi học →
                </Text>
              </Pressable>
            ) : (
              <Text className="text-[12px] leading-[17px] text-ink-secondary">
                Hôm nay chưa có buổi học.
              </Text>
            )}
          </View>

          {/* Section 2: Bài tập sắp đến hạn (exact Figma F013 card) */}
          <View className="gap-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
                Bài tập sắp đến hạn
              </Text>
              <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.ASSIGNMENTS)}>
                <Text className="text-[12px] font-semibold text-primary">Tất cả →</Text>
              </Pressable>
            </View>

            {demo || work ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname:
                      work?.kind === 'quiz'
                        ? ROUTES.STUDENT_ASSIGNMENTS.QUIZ_INTRO
                        : ROUTES.STUDENT_ASSIGNMENTS.ESSAY_DETAIL,
                    params: { id: demo ? (upcomingAssignment?.id ?? 'asg-1') : work!.id },
                  })
                }
                className="min-h-[110px] justify-between gap-3 rounded-[20px] bg-surface p-4 active:opacity-90"
              >
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-primary-soft">
                    <Image
                      source={require('@/assets/figma/icon-pencil-gray.svg')}
                      style={{ width: 20, height: 20 }}
                      contentFit="contain"
                    />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text
                      className="text-[14px] font-semibold leading-5 text-ink-primary"
                      numberOfLines={2}
                    >
                      {demo
                        ? (upcomingAssignment?.title ??
                          'Bài tập 03: Thiết kế luồng Onboarding & Đăng nhập')
                        : work!.title}
                    </Text>
                    <Text className="text-[12px] leading-[17px] text-ink-secondary">
                      {demo
                        ? (upcomingAssignment?.className ?? 'Thiết kế giao diện UX01')
                        : work!.class.name}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={NetHocColors.primary} />
                </View>

                <Badge
                  label={`Hạn ${demo ? (upcomingAssignment?.dueDateLabel ?? '23:59 · 14/10/2026') : when(work!.dueAt)}`}
                  tone="warning"
                />
              </Pressable>
            ) : (
              <Text className="text-[12px] leading-[17px] text-ink-secondary">
                Không có bài sắp đến hạn.
              </Text>
            )}
          </View>

          {/* Section 3: Tiếp tục học (exact Figma F013 horizontal card with real photo thumb) */}
          {(demo || resume) && (
            <View className="gap-3">
              <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
                Tiếp tục học
              </Text>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname:
                      demo || resume!.lesson.kind === 'video'
                        ? ROUTES.STUDENT_LESSONS.VIDEO
                        : resume!.lesson.kind === 'pdf'
                          ? ROUTES.STUDENT_LESSONS.PDF
                          : ROUTES.STUDENT_LESSONS.READING,
                    params: { id: demo ? 'les-2' : resume!.lesson.id },
                  })
                }
                className="flex-row items-center gap-3.5 rounded-[18px] bg-surface p-4 active:opacity-90"
              >
                <View className="flex-1 gap-1.5">
                  <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                    {demo ? '07. Tư duy thiết kế' : resume!.lesson.title}
                  </Text>
                  <Text className="text-[12px] text-ink-secondary">
                    {demo ? 'Đang xem 01:40 / 12:00' : 'Tiến độ đã lưu'}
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
          )}

          {/* Section 4: Mới từ lớp học */}
          {(demo ? latestAnnouncement : announcement) ? (
            <View className="gap-3">
              <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
                Mới từ lớp học
              </Text>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: ROUTES.STUDENT_CLASS.ANNOUNCEMENT,
                    params: { id: demo ? latestAnnouncement!.id : announcement!.id },
                  })
                }
                className="gap-2 rounded-[18px] bg-surface p-4 active:opacity-90"
              >
                <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                  {demo ? latestAnnouncement!.title : announcement!.title}
                </Text>
                <Text className="text-[12px] leading-[17px] text-ink-secondary">
                  {demo ? latestAnnouncement!.authorName : announcement!.class.lecturer.fullName} ·{' '}
                  {demo
                    ? (latestAnnouncementClass?.name ?? 'Thiết kế giao diện UX01')
                    : announcement!.class.name}
                </Text>
                <Text className="text-[12px] font-semibold text-primary">
                  {demo ? latestAnnouncement!.createdAt : when(announcement!.publishAt)} ·{' '}
                  {demo ? latestAnnouncement!.comments.length : announcement!._count.comments} bình
                  luận · Xem lớp →
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
