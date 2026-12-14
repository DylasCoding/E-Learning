import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Eye, FileText, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type PreviewTab = 'overview' | 'materials' | 'qa';

/**
 * F067 — Xem trước bài giảng như sinh viên (tái sử dụng cấu trúc giao diện học bài Module 3)
 */
export default function LessonStudentPreviewScreen() {
  const { title, chapter, type, description } = useLocalSearchParams<{
    title?: string;
    chapter?: string;
    type?: string;
    description?: string;
  }>();

  const showToast = useToastStore((s) => s.show);
  const [activeTab, setActiveTab] = useState<PreviewTab>('overview');
  const [playing, setPlaying] = useState(false);

  const lessonTitle = title || 'Bài 05: Nguyên lý phân cấp thị giác trong Mobile UI';
  const chapterTitle = chapter || 'Chương 2 · Quy trình UX Research';
  const lessonDescription =
    description ||
    'Tìm hiểu cách dùng kích thước chữ, độ tương phản và khoảng trắng để dẫn dắt mắt người dùng trên màn hình di động.';

  return (
    <ScreenContainer className="bg-background">
      {/* Top Preview Mode Banner matching Figma F067 */}
      <View className="flex-row items-center justify-between bg-[#fef3c7] px-5 py-2.5">
        <View className="flex-row items-center gap-2">
          <Eye size={16} color={NetHocColors.warning} />
          <Text className="text-[12px] font-bold text-[#a45309]">
            Đang xem trước giao diện Sinh viên
          </Text>
        </View>
        <Pressable onPress={() => router.back()}>
          <Text className="text-[12px] font-bold text-primary">Đóng</Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 28, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Video / Media Player Preview matching Student F024 */}
        <Pressable
          onPress={() => {
            setPlaying((p) => !p);
            showToast(playing ? 'Tạm dừng xem trước' : 'Đang phát xem trước video', 'info');
          }}
          className="relative h-[220px] w-full bg-slate-900">
          <Image
            source={require('@/assets/figma/lesson-thumb.png')}
            style={{ width: '100%', height: '100%', opacity: playing ? 0.92 : 0.72 }}
            contentFit="cover"
          />
          <View className="absolute inset-0 items-center justify-center">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-primary/90">
              <Play size={24} color="#ffffff" fill="#ffffff" />
            </View>
          </View>
          <View className="absolute bottom-3 left-4 right-4 flex-row items-center justify-between">
            <View className="rounded-full bg-black/60 px-2.5 py-1">
              <Text className="text-[11px] font-semibold text-white">
                {playing ? '02:14 / 09:00' : '00:00 / 09:00'}
              </Text>
            </View>
            <View className="rounded-full bg-black/60 px-2.5 py-1">
              <Text className="text-[11px] font-semibold text-white">
                {type === 'pdf' ? 'Slide PDF' : type === 'reading' ? 'Bài đọc' : 'HD 1080p'}
              </Text>
            </View>
          </View>
        </Pressable>

        {/* Lesson Header Info */}
        <View className="gap-2 px-5">
          <View className="flex-row items-center gap-2">
            <Badge label={chapterTitle} tone="primary" />
          </View>
          <Text className="text-[19px] font-bold leading-[26px] text-ink-primary">
            {lessonTitle}
          </Text>
          <Text className="text-[13px] text-ink-secondary">
            ThS. Trần Quốc Bảo · Thời lượng dự kiến 9 phút
          </Text>
        </View>

        {/* Student-facing Tabs */}
        <View className="flex-row border-b border-border px-5">
          {(
            [
              { key: 'overview', label: 'Tổng quan' },
              { key: 'materials', label: 'Tài liệu' },
              { key: 'qa', label: 'Hỏi đáp' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                className={cn(
                  'flex-1 items-center border-b-2 pb-3',
                  active ? 'border-primary' : 'border-transparent'
                )}>
                <Text
                  className={cn(
                    'text-[13px] font-semibold',
                    active ? 'text-primary' : 'text-ink-secondary'
                  )}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Tab Body */}
        <View className="px-5">
          {activeTab === 'overview' ? (
            <View className="gap-3 rounded-[20px] bg-surface p-4">
              <Text className="text-[15px] font-bold text-ink-primary">Nội dung bài học</Text>
              <Text className="text-[14px] leading-[22px] text-ink-secondary">
                {lessonDescription}
              </Text>
              <View className="gap-1.5 rounded-[14px] bg-primary-soft p-3.5">
                <Text className="text-[12px] font-bold text-primary">Mục tiêu sau bài học</Text>
                <Text className="text-[13px] text-ink-primary">
                  • Nắm vững 3 cấp độ phân cấp thị giác cho màn hình mobile
                </Text>
                <Text className="text-[13px] text-ink-primary">
                  • Áp dụng đúng hệ khoảng cách 8pt trong bài tập thực hành
                </Text>
              </View>
            </View>
          ) : null}

          {activeTab === 'materials' ? (
            <View className="gap-3 rounded-[20px] bg-surface p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-primary-soft">
                  <FileText size={18} color={NetHocColors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-[14px] font-bold text-ink-primary">
                    Slide_Bai05_Visual_Hierarchy.pdf
                  </Text>
                  <Text className="text-[12px] text-ink-secondary">4.2 MB · 24 trang</Text>
                </View>
              </View>
            </View>
          ) : null}

          {activeTab === 'qa' ? (
            <View className="rounded-[20px] bg-surface p-4">
              <Text className="text-[14px] text-ink-secondary">
                Khu vực Hỏi đáp bài học sẽ hiển thị câu hỏi của sinh viên sau khi bài giảng được
                đăng.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom Return CTA */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button label="Quay lại chỉnh sửa" onPress={() => router.back()} />
      </View>
    </ScreenContainer>
  );
}
