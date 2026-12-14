import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Bell, BookOpen, ChevronRight } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Badge, Card, EmptyState, SkeletonCard } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useDevScenarioStore, useToastStore } from '@/store';

/**
 * F013 — Trang chủ sinh viên khớp từng chi tiết Figma node 759:18382
 */
export default function StudentHomeScreen() {
  const user = useAuthStore((s) => s.user);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);
  const notifications = useMockDbStore((s) => s.notifications);
  const showToast = useToastStore((s) => s.show);

  const joinedClasses = classes.filter(
    (c) => c.status === 'active' && c.enrollmentStatus === 'joined'
  );
  const unreadNoti = notifications.filter((n) => !n.read).length;
  const latestAnnouncement = announcements[0];

  const firstName = (user?.fullName ?? 'Nguyễn Minh Anh').split(' ').slice(-2).join(' ');
  const learnedMinutes = 38;
  const goalMinutes = 60;
  const progressPct = Math.round((learnedMinutes / goalMinutes) * 100);

  return (
    <View className="flex-1 bg-background">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Blue Hero Header matching Figma F013 */}
        <View className="bg-primary pb-14">
          <SafeAreaView edges={['top']} className="px-5 pt-2">
            <View className="flex-row items-center justify-between py-3">
              <View className="flex-1 pr-3">
                <Text className="text-[24px] font-bold text-white" numberOfLines={1}>
                  Xin chào, {firstName}!
                </Text>
                <Text className="mt-0.5 text-[14px] text-white/90">
                  Mỗi ngày, tiến xa hơn cùng Nét Học.
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => router.push(ROUTES.SHARED.NOTIFICATIONS)}
                  className="relative h-9 w-9 items-center justify-center rounded-full bg-white/15 active:bg-white/25">
                  <Bell size={18} color={NetHocColors.white} />
                  {unreadNoti > 0 ? (
                    <View className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-toast-warning" />
                  ) : null}
                </Pressable>
                <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.PROFILE)}>
                  <Avatar name={user?.fullName ?? 'Minh Anh'} size="md" />
                </Pressable>
              </View>
            </View>
          </SafeAreaView>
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
          <Text className="text-[13px] text-ink-secondary">Thứ Tư · 14/10/2026</Text>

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
                  <Pressable onPress={() => showToast('Lịch tuần (F092-W) sẽ mở ở Phase 8', 'info')}>
                    <Text className="text-[12px] font-semibold text-primary">Xem lịch →</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_CLASS.SESSION,
                      params: { id: 'ses-today' },
                    })
                  }
                  className="gap-3 rounded-[18px] bg-surface p-4 active:opacity-90">
                  <Badge label="18:00 – 19:30 · Sắp diễn ra" tone="primary" />

                  <View className="flex-row items-center gap-3">
                    <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                      <Image
                        source={require('@/assets/figma/icon-video-gray.svg')}
                        style={{ width: 22, height: 22 }}
                        contentFit="contain"
                      />
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text className="text-[15px] font-bold text-ink-primary">
                        Tư duy thiết kế
                      </Text>
                      <Text className="text-[13px] text-ink-secondary">
                        Thiết kế UI/UX căn bản · Trực tuyến
                      </Text>
                    </View>
                    <ChevronRight size={16} color={NetHocColors.primary} />
                  </View>

                  <Text className="text-[12px] font-medium text-ink-secondary">
                    GV Lý Quỳnh Trân · Xem chi tiết buổi học →
                  </Text>
                </Pressable>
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
                      params: { id: 'asg-1' },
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
                      <Text className="text-[15px] font-bold text-ink-primary">
                        Phác thảo chân dung người dùng
                      </Text>
                      <Text className="text-[13px] text-ink-secondary">Thiết kế UI/UX căn bản</Text>
                    </View>
                    <ChevronRight size={16} color={NetHocColors.primary} />
                  </View>

                  <Badge label="Còn 14 giờ · Hạn 14/10, 23:59" tone="warning" />
                </Pressable>
              </View>

              {/* Section 3: Tiếp tục học (exact Figma F013 horizontal card with real photo thumb) */}
              <View className="gap-3">
                <Text className="text-[18px] font-bold text-ink-primary">Tiếp tục học</Text>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_LESSONS.VIDEO,
                      params: { id: 'les-2' },
                    })
                  }
                  className="flex-row items-center gap-3.5 rounded-[18px] bg-surface p-4 active:opacity-90">
                  <View className="flex-1 gap-1.5">
                    <Text className="text-[15px] font-bold text-ink-primary">
                      07. Tư duy thiết kế
                    </Text>
                    <Text className="text-[12px] text-ink-secondary">Đang xem 01:40 / 12:00</Text>
                    <Text className="pt-1 text-[13px] font-semibold text-primary">Học tiếp →</Text>
                  </View>
                  <Image
                    source={require('@/assets/figma/lesson-thumb.png')}
                    style={{ width: 108, height: 74, borderRadius: 12 }}
                    contentFit="cover"
                  />
                </Pressable>
              </View>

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
                      Chuẩn bị cho buổi học tối nay
                    </Text>
                    <Text className="text-[13px] text-ink-secondary">
                      Cô Lý Quỳnh Trân · Thiết kế UI/UX căn bản
                    </Text>
                    <Text className="text-[12px] font-semibold text-primary">
                      08:30 · {latestAnnouncement.comments.length} bình luận · Xem lớp →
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
