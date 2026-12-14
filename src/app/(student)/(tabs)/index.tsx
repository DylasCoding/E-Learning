import { router } from 'expo-router';
import {
  Bell,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  FileText,
  PlayCircle,
  Plus,
} from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Badge, Button, Card, EmptyState, SkeletonCard } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useDevScenarioStore, useToastStore } from '@/store';

/**
 * F013 — Trang chủ sinh viên (Mặc định · Đang tải · Chưa tham gia lớp)
 */
export default function StudentHomeScreen() {
  const user = useAuthStore((s) => s.user);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);
  const assignments = useMockDbStore((s) => s.assignments);
  const notifications = useMockDbStore((s) => s.notifications);
  const showToast = useToastStore((s) => s.show);

  const joinedClasses = classes.filter(
    (c) => c.status === 'active' && c.enrollmentStatus === 'joined'
  );
  const unreadNoti = notifications.filter((n) => !n.read).length;
  const dueAssignment = assignments.find((a) => a.status === 'todo');
  const latestAnnouncement = announcements[0];

  const firstName = (user?.fullName ?? 'Nguyễn Minh Anh').split(' ').slice(-2).join(' ');
  const learnedMinutes = 38;
  const goalMinutes = 60;
  const progressPct = Math.round((learnedMinutes / goalMinutes) * 100);

  return (
    <View className="flex-1 bg-background">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        {/* Blue Hero Header matching Figma F013 */}
        <View className="bg-primary pb-14">
          <SafeAreaView edges={['top']} className="px-5 pt-2">
            <View className="flex-row items-center justify-between py-3">
              <View className="flex-1 pr-3">
                <Text className="text-[22px] font-bold text-white" numberOfLines={1}>
                  Xin chào, {firstName}!
                </Text>
                <Text className="mt-0.5 text-[13px] text-white/85">
                  Mỗi ngày, tiến xa hơn cùng Nét Học.
                </Text>
              </View>

              <View className="flex-row items-center gap-2.5">
                <Pressable
                  onPress={() => router.push(ROUTES.SHARED.NOTIFICATIONS)}
                  className="relative h-10 w-10 items-center justify-center rounded-full bg-white/15 active:bg-white/25">
                  <Bell size={20} color={NetHocColors.white} />
                  {unreadNoti > 0 ? (
                    <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-toast-warning" />
                  ) : null}
                </Pressable>
                <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.PROFILE)}>
                  <Avatar name={user?.fullName ?? 'Minh Anh'} size="md" />
                </Pressable>
              </View>
            </View>
          </SafeAreaView>
        </View>

        {/* Overlapping Learning Summary Card */}
        <View className="-mt-11 px-5">
          <Card
            className="gap-2 rounded-[20px] p-[18px]"
            style={{
              shadowColor: '#0f172a',
              shadowOpacity: 0.08,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
            }}>
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-semibold tracking-[0.4px] text-ink-secondary">
                THỜI GIAN HỌC HÔM NAY
              </Text>
              <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.CLASSES)}>
                <Text className="text-[12px] font-semibold text-primary">Mục tiêu của bạn</Text>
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
          </Card>
        </View>

        {/* Screen Body */}
        <View className="mt-4 gap-5 px-5">
          <Text className="text-[13px] text-ink-secondary">Thứ Tư · 14/10/2026</Text>

          {scenario === 'slow' ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : scenario === 'empty' || joinedClasses.length === 0 ? (
            <Card className="py-4">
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
              {/* Section 1: Lịch học hôm nay */}
              <View className="gap-2.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[17px] font-bold text-ink-primary">Lịch học hôm nay</Text>
                  <Pressable
                    onPress={() => showToast('Lịch tuần (F092-W) sẽ mở ở Phase 8', 'info')}>
                    <Text className="text-[12px] font-semibold text-primary">Xem lịch →</Text>
                  </Pressable>
                </View>

                <Card
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_CLASS.SESSION,
                      params: { id: 'ses-today' },
                    })
                  }
                  className="gap-2.5">
                  <View className="flex-row items-center justify-between">
                    <Badge label="18:00 – 19:30 · Sắp diễn ra" tone="primary" />
                    <ChevronRight size={18} color={NetHocColors.textSecondary} />
                  </View>
                  <Text className="text-[16px] font-bold text-ink-primary">Tư duy thiết kế</Text>
                  <Text className="text-[13px] text-ink-secondary">
                    {joinedClasses[0]?.name} · Trực tuyến
                  </Text>
                  <View className="flex-row items-center gap-1.5 border-t border-border pt-2.5">
                    <Calendar size={14} color={NetHocColors.primary} />
                    <Text className="text-[12px] font-semibold text-primary">
                      {joinedClasses[0]?.lecturerName} · Xem chi tiết buổi học →
                    </Text>
                  </View>
                </Card>
              </View>

              {/* Section 2: Bài tập sắp đến hạn */}
              {dueAssignment ? (
                <View className="gap-2.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[17px] font-bold text-ink-primary">
                      Bài tập sắp đến hạn
                    </Text>
                    <Pressable onPress={() => router.push(ROUTES.STUDENT_TABS.ASSIGNMENTS)}>
                      <Text className="text-[12px] font-semibold text-primary">Tất cả →</Text>
                    </Pressable>
                  </View>

                  <Card
                    onPress={() => router.push(ROUTES.STUDENT_TABS.ASSIGNMENTS)}
                    className="gap-2">
                    <View className="flex-row items-start justify-between gap-2">
                      <View className="flex-1 gap-1">
                        <Text className="text-[15px] font-bold text-ink-primary">
                          {dueAssignment.title}
                        </Text>
                        <Text className="text-[13px] text-ink-secondary">
                          {dueAssignment.className}
                        </Text>
                      </View>
                      <ChevronRight size={18} color={NetHocColors.textSecondary} />
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <Clock size={14} color={NetHocColors.warning} />
                      <Text className="text-[12px] font-semibold text-warning">
                        Còn 14 giờ · Hạn {dueAssignment.dueDateLabel}
                      </Text>
                    </View>
                  </Card>
                </View>
              ) : null}

              {/* Section 3: Tiếp tục học */}
              <View className="gap-2.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[17px] font-bold text-ink-primary">Tiếp tục học</Text>
                  <Pressable onPress={() => router.push(ROUTES.STUDENT_LESSONS.LIST)}>
                    <Text className="text-[12px] font-semibold text-primary">Tất cả bài học →</Text>
                  </Pressable>
                </View>
                <Card
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_LESSONS.VIDEO,
                      params: { id: 'les-2' },
                    })
                  }
                  className="flex-row items-center gap-3.5">
                  <View className="h-14 w-14 items-center justify-center rounded-[14px] bg-primary-soft">
                    <PlayCircle size={28} color={NetHocColors.primary} />
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="text-[15px] font-bold text-ink-primary">
                      02. Thiết kế Component & Variants
                    </Text>
                    <Text className="text-[12px] text-ink-secondary">Đang xem 01:40 / 09:00</Text>
                    <Text className="text-[12px] font-semibold text-primary">Học tiếp →</Text>
                  </View>
                </Card>
              </View>

              {/* Section 4: Mới từ lớp học */}
              {latestAnnouncement ? (
                <View className="gap-2.5">
                  <Text className="text-[17px] font-bold text-ink-primary">Mới từ lớp học</Text>
                  <Card
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_CLASS.ANNOUNCEMENT,
                        params: { id: latestAnnouncement.id },
                      })
                    }
                    className="gap-2">
                    <View className="flex-row items-center gap-2">
                      <FileText size={16} color={NetHocColors.primary} />
                      <Text className="flex-1 text-[15px] font-bold text-ink-primary">
                        {latestAnnouncement.title}
                      </Text>
                    </View>
                    <Text className="text-[13px] text-ink-secondary" numberOfLines={2}>
                      {latestAnnouncement.content}
                    </Text>
                    <Text className="text-[12px] font-medium text-primary">
                      {latestAnnouncement.createdAt} · {latestAnnouncement.comments.length} bình
                      luận · Xem chi tiết →
                    </Text>
                  </Card>
                </View>
              ) : null}

              {/* Quick Join CTA */}
              <Button
                label="Tham gia lớp học mới"
                variant="soft"
                size="md"
                leftIcon={<Plus size={18} color={NetHocColors.primary} />}
                onPress={() => router.push(ROUTES.STUDENT_CLASS.JOIN)}
              />
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
