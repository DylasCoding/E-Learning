import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { MoreVertical } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type LecturerClassTab = 'feed' | 'lessons' | 'assignments' | 'students' | 'grades';

/**
 * F055 — Bảng tin lớp giảng viên khớp từng chi tiết Figma node 759:26808
 */
export default function LecturerClassDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [activeTab, setActiveTab] = useState<LecturerClassTab>('feed');

  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);
  const showToast = useToastStore((s) => s.show);

  const cls = classes.find((c) => c.id === id) ?? classes[0];
  const classAnnouncements = announcements.filter(
    (a) => a.classId === cls.id || cls.id === 'cls-ux01'
  );

  const handleTabPress = (tab: LecturerClassTab) => {
    setActiveTab(tab);
    if (tab === 'lessons') {
      router.push(ROUTES.LECTURER_LESSONS.MANAGE);
    } else if (tab === 'students') {
      router.push({ pathname: ROUTES.LECTURER_CLASS.STUDENTS, params: { id: cls.id } });
    } else if (tab === 'assignments' || tab === 'grades') {
      showToast('Giao bài & Sổ điểm lớp (Module 8) sẽ mở ở Phase 7', 'info');
    }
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
          <Text className="text-[16px] font-bold text-ink-primary">Lớp học của tôi</Text>
        </View>

        <Pressable
          onPress={() =>
            router.push({ pathname: ROUTES.LECTURER_CLASS.SETTINGS, params: { id: cls.id } })
          }
          hitSlop={10}
          className="h-9 w-9 items-center justify-center">
          <MoreVertical size={20} color={NetHocColors.textPrimary} />
        </Pressable>
      </View>

      <View className="flex-1 justify-between">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 24, gap: 16 }}
          showsVerticalScrollIndicator={false}>
          {/* Split Hero Banner matching Figma F055 */}
          <View className="px-5 pt-1">
            <View className="h-[154px] flex-row overflow-hidden rounded-[20px] bg-primary-soft">
              <View className="flex-1 justify-between p-4">
                <View className="self-start rounded-full bg-[#7dd3fc] px-3 py-1">
                  <Text className="text-[12px] font-bold text-ink-primary">
                    {cls.studentCount} sinh viên
                  </Text>
                </View>
                <Text
                  className="text-[20px] font-bold leading-[26px] text-ink-primary"
                  numberOfLines={3}>
                  {cls.name}
                </Text>
              </View>
              <Image
                source={require('@/assets/figma/lesson-thumb.png')}
                style={{ width: '48%', height: '100%' }}
                contentFit="cover"
              />
            </View>
          </View>

          {/* 3 Equal Outlined Action Buttons matching Figma F055 */}
          <View className="flex-row gap-2.5 px-5">
            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.LECTURER_CLASS.ATTENDANCE, params: { id: cls.id } })
              }
              className="flex-1 items-center rounded-[12px] border border-primary bg-surface py-2.5 active:bg-primary-soft/50">
              <Text className="text-[13px] font-semibold text-primary">Điểm danh</Text>
            </Pressable>
            <Pressable
              onPress={() => showToast('Báo cáo lớp học (Module 9) sẽ mở ở Phase 7', 'info')}
              className="flex-1 items-center rounded-[12px] border border-primary bg-surface py-2.5 active:bg-primary-soft/50">
              <Text className="text-[13px] font-semibold text-primary">Báo cáo</Text>
            </Pressable>
            <Pressable
              onPress={() => showToast('Hỏi đáp lớp (Module 10) sẽ mở ở Phase 8', 'info')}
              className="flex-1 items-center rounded-[12px] border border-primary bg-surface py-2.5 active:bg-primary-soft/50">
              <Text className="text-[13px] font-semibold text-primary">Hỏi đáp</Text>
            </Pressable>
          </View>

          {/* 5 Underline Tabs matching Figma F055 */}
          <View className="flex-row border-b border-border px-4">
            {(
              [
                { key: 'feed', label: 'Bảng tin' },
                { key: 'lessons', label: 'Bài giảng' },
                { key: 'assignments', label: 'Bài tập' },
                { key: 'students', label: 'Sinh viên' },
                { key: 'grades', label: 'Điểm' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => handleTabPress(tab.key)}
                  className={cn(
                    'flex-1 items-center border-b-2 pb-3',
                    active ? 'border-primary' : 'border-transparent'
                  )}>
                  <Text
                    className={cn(
                      'text-[12px] font-semibold',
                      active ? 'text-primary' : 'text-ink-secondary'
                    )}
                    numberOfLines={1}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Feed posts matching Figma F055 */}
          <View className="gap-4 px-5">
            {classAnnouncements.map((ann, idx) => (
              <View key={ann.id} className="gap-2">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[12px] text-ink-secondary">
                    {ann.authorName} · {ann.createdAt}
                  </Text>
                  {ann.pinned || idx === 0 ? (
                    <Text className="text-[12px] font-bold text-primary">Đã ghim</Text>
                  ) : null}
                </View>

                <View
                  className={cn(
                    'gap-2 rounded-[20px] p-5',
                    idx === 0 ? 'bg-primary-soft' : 'bg-surface'
                  )}>
                  <Text className="text-[17px] font-bold text-ink-primary">{ann.title}</Text>
                  <Text className="text-[14px] leading-[21px] text-ink-secondary">
                    {ann.content}
                  </Text>
                </View>

                <Text className="text-[12px] text-ink-secondary">
                  Đã xem 38/{Math.max(cls.studentCount, 40)} · {ann.comments.length} bình luận
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
          <Button
            label="Đăng bài"
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_CLASS.POST_ANNOUNCEMENT,
                params: { id: cls.id },
              })
            }
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
