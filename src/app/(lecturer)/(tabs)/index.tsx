import { router } from 'expo-router';
import { BookOpen, Calendar, Pencil, Plus } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Card, EmptyState, SkeletonCard } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useDevScenarioStore, useToastStore } from '@/store';

const TODAY_SCHEDULE = [
  {
    id: 'cls-ux01',
    title: 'Toán cao cấp · MAT101.01',
    time: '07:30–08:15',
    room: 'Phòng A201 · Hàm số bậc hai',
  },
  {
    id: 'cls-rn02',
    title: 'Vật lý đại cương · PHY101.02',
    time: '09:20–10:05',
    room: 'Phòng B102 · Dao động điều hòa',
  },
];

/**
 * F051 — Trang chủ giảng viên (Mặc định · Trống · Đang tải)
 * Khớp từng chi tiết Figma node 759:26473
 */
export default function LecturerHomeScreen() {
  const scenario = useDevScenarioStore((s) => s.scenario);
  const classes = useMockDbStore((s) => s.classes);
  const leaveRequests = useMockDbStore((s) => s.leaveRequests);
  const showToast = useToastStore((s) => s.show);

  const activeClasses = classes.filter((c) => c.status === 'active');
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'pending').length;

  return (
    <View className="flex-1 bg-background">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Clean White Header matching Figma F051 */}
        <SafeAreaView edges={['top']} className="bg-surface px-5 pb-5 pt-2">
          <View className="flex-row items-center justify-between py-2">
            <View className="flex-1 pr-3">
              <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
                Xin chào, cô Trân!
              </Text>
              <Text className="mt-0.5 text-[14px] text-ink-secondary">
                Một ngày dạy học thật ý nghĩa.
              </Text>
            </View>
            <Pressable onPress={() => router.push(ROUTES.LECTURER_TABS.PROFILE)}>
              <Avatar name="Lý Quỳnh Trân" size="lg" />
            </Pressable>
          </View>

          {/* TIẾT DẠY HÔM NAY Card */}
          <View
            className="mt-4 gap-2 rounded-[20px] border border-slate-100 bg-surface p-[18px]"
            style={{
              shadowColor: '#0f172a',
              shadowOpacity: 0.05,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 2,
            }}>
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-medium tracking-[0.4px] text-ink-secondary">
                TIẾT DẠY HÔM NAY
              </Text>
              <Pressable onPress={() => showToast('Lịch giảng dạy (F092) sẽ mở ở Phase 8', 'info')}>
                <Text className="text-[12px] font-semibold text-primary">Lịch dạy →</Text>
              </Pressable>
            </View>
            <View className="flex-row items-baseline gap-1">
              <Text className="text-[26px] font-bold text-ink-primary">2</Text>
              <Text className="text-[13px] text-ink-secondary">/ 4 tiết</Text>
            </View>
            <View className="h-[6px] w-full overflow-hidden rounded-full bg-border">
              <View className="h-full w-1/2 rounded-full bg-primary" />
            </View>
          </View>
        </SafeAreaView>

        <View className="mt-4 gap-5 px-5">
          {scenario === 'slow' ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : scenario === 'empty' ? (
            <Card bordered={false}>
              <EmptyState
                icon={<BookOpen size={28} color={NetHocColors.primary} />}
                title="Chưa có lớp giảng dạy nào"
                description="Tạo lớp học đầu tiên để bắt đầu quản lý sinh viên, đăng bài giảng và giao bài tập."
                actionLabel="+ Tạo lớp học"
                onAction={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
              />
            </Card>
          ) : (
            <>
              {/* 2 Soft-blue Quick Action Bars matching Figma F051 */}
              <View className="gap-3">
                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_TABS.GRADING)}
                  className="flex-row items-center justify-between rounded-[16px] bg-primary-soft px-4 py-3 active:opacity-85">
                  <View className="flex-row items-center gap-3">
                    <Pencil size={18} color={NetHocColors.primary} />
                    <Text className="text-[15px] font-bold text-ink-primary">bài chờ chấm</Text>
                  </View>
                  <View className="h-11 min-w-[44px] items-center justify-center rounded-full bg-surface px-2.5">
                    <Text className="text-[14px] font-bold text-primary">12 →</Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_CLASS.LEAVE_APPROVALS)}
                  className="flex-row items-center justify-between rounded-[16px] bg-primary-soft px-4 py-3 active:opacity-85">
                  <View className="flex-row items-center gap-3">
                    <Calendar size={18} color={NetHocColors.primary} />
                    <Text className="text-[15px] font-bold text-ink-primary">
                      đơn xin nghỉ chờ duyệt
                    </Text>
                  </View>
                  <View className="h-11 min-w-[44px] items-center justify-center rounded-full bg-surface px-2.5">
                    <Text className="text-[14px] font-bold text-primary">{pendingLeaves} →</Text>
                  </View>
                </Pressable>
              </View>

              {/* Lịch dạy hôm nay */}
              <View className="gap-3">
                <Text className="text-[19px] font-bold text-ink-primary">Lịch dạy hôm nay</Text>
                {TODAY_SCHEDULE.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.LECTURER_CLASS.ATTENDANCE,
                        params: { id: item.id },
                      })
                    }
                    className="gap-2 rounded-[18px] bg-surface p-4 active:opacity-90">
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-1 flex-row items-center gap-2.5">
                        <View className="h-4 w-4 rounded-full border-2 border-primary border-b-slate-200 border-l-slate-200" />
                        <Text className="flex-1 text-[15px] font-semibold text-ink-primary">
                          {item.title}
                        </Text>
                      </View>
                      <Text className="text-[12px] text-ink-secondary">{item.time}</Text>
                    </View>
                    <Text className="text-[13px] text-ink-secondary">{item.room}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Lớp gần đây */}
              <View className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[19px] font-bold text-ink-primary">Lớp gần đây</Text>
                  <Pressable onPress={() => router.push(ROUTES.LECTURER_TABS.CLASSES)}>
                    <Text className="text-[13px] font-semibold text-primary">Tất cả →</Text>
                  </Pressable>
                </View>

                {activeClasses.slice(0, 2).map((cls) => (
                  <Pressable
                    key={cls.id}
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.LECTURER_CLASS.DETAIL,
                        params: { id: cls.id },
                      })
                    }
                    className="flex-row items-center justify-between rounded-[18px] bg-surface p-4 active:opacity-90">
                    <View className="flex-1 gap-0.5">
                      <Text className="text-[15px] font-bold text-ink-primary">{cls.name}</Text>
                      <Text className="text-[12px] text-ink-secondary">
                        Mã lớp {cls.code} · {cls.studentCount} sinh viên
                      </Text>
                    </View>
                    <Text className="text-[13px] font-semibold text-primary">Vào lớp →</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Floating + FAB matching Figma F051 */}
      <Pressable
        onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
        accessibilityLabel="Tạo lớp học mới"
        className="absolute bottom-5 right-5 h-14 w-14 items-center justify-center rounded-full bg-primary active:bg-primary-dark"
        style={{
          shadowColor: '#2563eb',
          shadowOpacity: 0.35,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}>
        <Plus size={26} color={NetHocColors.white} />
      </Pressable>
    </View>
  );
}
