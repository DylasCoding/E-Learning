import { Library } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Clock, MoreVertical, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { BottomSheet, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { ClassLessonsContent } from '@/features/lessons';

/**
 * F023 — Bài học của lớp khớp từng chi tiết Figma (nodes 759:17523 & 759:17567)
 */
export default function LessonListScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Library />;
}
function DemoScreen() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [lockedMode, setLockedMode] = useState(false);

  return (
    <ScreenContainer className="bg-background">
      {/* Borderless top header matching Figma F023 */}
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
          <Text className="text-[16px] font-bold text-ink-primary">Bài học của lớp</Text>
        </View>

        <Pressable
          onPress={() => setMenuOpen(true)}
          hitSlop={10}
          className="h-9 w-9 items-center justify-center">
          <MoreVertical size={20} color={NetHocColors.textMuted} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: 32, gap: 18 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1.5">
          <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
            Thiết kế giao diện UX01
          </Text>
          <Text className="text-[14px] text-ink-secondary">ThS. Trần Quốc Bảo · 12 bài học</Text>
        </View>

        <ClassLessonsContent lockedMode={lockedMode} />
      </ScrollView>

      <BottomSheet
        visible={menuOpen}
        title="Tùy chọn bài học"
        onClose={() => setMenuOpen(false)}>
        <View className="gap-2.5">
          <Button
            label="Bài học đã tải (Offline)"
            variant="secondary"
            size="md"
            leftIcon={<WifiOff size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setMenuOpen(false);
              router.push(ROUTES.STUDENT_LESSONS.OFFLINE);
            }}
          />
          <Button
            label={
              lockedMode
                ? 'Chế độ F023: Bài 08 đang mở (Mặc định)'
                : 'Chế độ F023: Bài 08 chưa mở (Hẹn giờ đăng)'
            }
            variant="secondary"
            size="md"
            leftIcon={<Clock size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setLockedMode((m) => !m);
              setMenuOpen(false);
            }}
          />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
