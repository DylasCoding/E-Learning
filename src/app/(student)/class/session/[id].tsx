import { LearningView } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar, ChevronRight, MoreVertical, Paperclip, User } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, BottomSheet, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import type { ClassSessionDetail } from '@/features/classes';
import { useToastStore } from '@/store';

const AGENDA_ITEMS = [
  '18:00 · Ôn lại nghiên cứu người dùng',
  '18:15 · Thực hành 5 bước tư duy thiết kế',
  '19:00 · Thảo luận nhóm và nhận xét',
  '19:20 · Hỏi đáp, hướng dẫn bài tập',
];

/**
 * F020 — Chi tiết buổi học khớp từng chi tiết Figma (nodes 759:18992, 759:19057, 759:19123)
 */
export default function SessionDetailScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LearningView />;
}
function DemoScreen() {
  const [status, setStatus] = useState<ClassSessionDetail['status']>('upcoming');
  const [menuOpen, setMenuOpen] = useState(false);

  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const statusBadge = {
    upcoming: { label: 'Sắp diễn ra', tone: 'primary' as const },
    live: { label: 'Đang diễn ra', tone: 'primary' as const },
    ended: { label: 'Đã kết thúc', tone: 'success' as const },
  }[status];

  return (
    <ScreenContainer className="bg-background">
      {/* Borderless top header matching Figma F020 */}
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
          <Text className="text-[16px] font-bold text-ink-primary">Chi tiết buổi học</Text>
        </View>

        <Pressable
          onPress={() => setMenuOpen(true)}
          hitSlop={10}
          accessibilityLabel="Đổi trạng thái buổi học"
          className="h-9 w-9 items-center justify-center">
          <MoreVertical size={20} color={NetHocColors.textMuted} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: 36, gap: 20 }}
        showsVerticalScrollIndicator={false}>
        {/* Title block */}
        <View className="gap-2.5">
          <Badge label={statusBadge.label} tone={statusBadge.tone} />
          <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
            Tư duy thiết kế
          </Text>
          <Text className="text-[14px] text-ink-secondary">Thiết kế UI/UX căn bản</Text>
        </View>

        {/* Soft-blue 3-row info card matching Figma F020 */}
        <View className="gap-5 rounded-[20px] bg-primary-soft p-5">
          <View className="flex-row items-center gap-4">
            <View className="h-7 w-7 items-center justify-center">
              <Calendar size={22} color={NetHocColors.textMuted} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[15px] font-bold text-ink-primary">Thứ Tư, 14/10/2026</Text>
              <Text className="text-[13px] text-ink-secondary">18:00 – 19:30 · 90 phút</Text>
            </View>
            <ChevronRight size={16} color={NetHocColors.primary} />
          </View>

          <View className="flex-row items-center gap-4">
            <View className="h-7 w-7 items-center justify-center">
              <User size={22} color={NetHocColors.textMuted} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[15px] font-bold text-ink-primary">GV Lý Quỳnh Trân</Text>
              <Text className="text-[13px] text-ink-secondary">Giảng viên UI/UX</Text>
            </View>
            <ChevronRight size={16} color={NetHocColors.primary} />
          </View>

          <Pressable
            onPress={() => showPreset('copy', 'Đã sao chép liên kết meet.google.com/net-hoc')}
            className="flex-row items-center gap-4 active:opacity-80">
            <View className="h-7 w-7 items-center justify-center">
              <Image
                source={require('@/assets/figma/icon-video-gray.svg')}
                style={{ width: 22, height: 22 }}
                contentFit="contain"
              />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[15px] font-bold text-ink-primary">Google Meet</Text>
              <Text className="text-[13px] text-ink-secondary">meet.google.com/net-hoc</Text>
            </View>
            <ChevronRight size={16} color={NetHocColors.primary} />
          </Pressable>
        </View>

        {/* Section: Nội dung buổi học */}
        <View className="gap-3">
          <Text className="text-[18px] font-bold text-ink-primary">Nội dung buổi học</Text>
          <View className="gap-3.5 rounded-[20px] bg-surface p-5">
            <Text className="text-[14px] font-bold text-ink-primary">Từ thấu cảm đến ý tưởng</Text>
            {AGENDA_ITEMS.map((line) => (
              <Text key={line} className="text-[14px] leading-[20px] text-ink-primary">
                {line}
              </Text>
            ))}
          </View>
        </View>

        {/* Section: Tài liệu chuẩn bị */}
        <View className="gap-3">
          <Text className="text-[18px] font-bold text-ink-primary">Tài liệu chuẩn bị</Text>
          <View className="gap-3 rounded-[20px] bg-surface p-4">
            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: 'les-4' } })
              }
              className="flex-row items-center gap-3.5 py-1 active:opacity-80">
              <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                <Paperclip size={18} color={NetHocColors.textMuted} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[15px] font-bold text-ink-primary">Tu_duy_thiet_ke.pdf</Text>
                <Text className="text-[12px] text-ink-secondary">
                  12 trang · 2,4 MB · Đọc trang 1–6
                </Text>
              </View>
              <ChevronRight size={16} color={NetHocColors.primary} />
            </Pressable>

            <View className="h-px bg-border" />

            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: 'les-2' } })
              }
              className="flex-row items-center gap-3.5 py-1 active:opacity-80">
              <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                <Image
                  source={require('@/assets/figma/icon-video-gray.svg')}
                  style={{ width: 20, height: 20 }}
                  contentFit="contain"
                />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[15px] font-bold text-ink-primary">
                  Bài 07 · Tư duy thiết kế
                </Text>
                <Text className="text-[12px] font-medium text-primary">
                  Video · 12 phút · Xem bài học →
                </Text>
              </View>
              <ChevronRight size={16} color={NetHocColors.primary} />
            </Pressable>
          </View>
        </View>

        {/* Bottom CTA block matching each of the 3 Figma F020 frames */}
        {status === 'upcoming' ? (
          <View className="gap-3 pt-1">
            <Text className="text-center text-[13px] text-ink-secondary">
              Phòng học mở lúc 17:55, trước giờ học 5 phút.
            </Text>
            <Pressable
              onPress={() =>
                showToast('Phòng học sẽ mở lúc 17:55 (nhấn ⋮ góc phải để đổi trạng thái demo)', 'info')
              }
              className="h-[52px] w-full items-center justify-center rounded-[12px] bg-[#afafaf]">
              <Text className="text-[14px] font-semibold text-ink-secondary">
                Vào lớp online · Chưa mở
              </Text>
            </Pressable>
          </View>
        ) : status === 'live' ? (
          <View className="gap-3 pt-1">
            <Text className="text-center text-[13px] font-semibold text-primary">
              24 sinh viên đang trong lớp
            </Text>
            <Button
              label="Vào lớp online"
              onPress={() => showToast('Đang mở Google Meet · meet.google.com/net-hoc', 'success')}
            />
          </View>
        ) : (
          <View className="gap-3 rounded-[20px] bg-surface p-5">
            <Text className="text-[15px] font-bold text-ink-primary">
              Buổi học đã kết thúc lúc 19:30
            </Text>
            <Text className="text-[13px] leading-[20px] text-ink-secondary">
              Xem lại bài giảng và hoàn thành bài tập trước 23:59 ngày 14/10.
            </Text>
            <Button
              label="Xem lại bài học →"
              onPress={() =>
                router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: 'les-2' } })
              }
            />
          </View>
        )}
      </ScrollView>

      {/* State switcher hidden cleanly inside ⋮ menu */}
      <BottomSheet
        visible={menuOpen}
        title="Trạng thái buổi học (Demo F020)"
        subtitle="Chuyển nhanh để xem 3 khung trạng thái trên Figma."
        onClose={() => setMenuOpen(false)}>
        <View className="gap-2.5">
          <Button
            label="Sắp diễn ra · 09:41"
            variant={status === 'upcoming' ? 'primary' : 'secondary'}
            size="md"
            onPress={() => {
              setStatus('upcoming');
              setMenuOpen(false);
            }}
          />
          <Button
            label="Đang diễn ra · 18:10"
            variant={status === 'live' ? 'primary' : 'secondary'}
            size="md"
            onPress={() => {
              setStatus('live');
              setMenuOpen(false);
            }}
          />
          <Button
            label="Đã kết thúc · 19:35"
            variant={status === 'ended' ? 'primary' : 'secondary'}
            size="md"
            onPress={() => {
              setStatus('ended');
              setMenuOpen(false);
            }}
          />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
