import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarClock, Check, Send } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { type MockLesson, useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

/**
 * F066 (Đăng & hẹn giờ cho nhiều nhóm lớp) & F066-S (Đăng bài giảng thành công)
 */
export default function PublishLessonScreen() {
  const { title, chapter, type } = useLocalSearchParams<{
    title?: string;
    chapter?: string;
    type?: string;
  }>();

  const classes = useMockDbStore((s) => s.classes);
  const createLesson = useMockDbStore((s) => s.createLesson);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === 'active'),
    [classes]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([
    activeClasses[0]?.id ?? 'cls-ux01',
  ]);
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('now');
  const [scheduleDate, setScheduleDate] = useState('16/10/2026');
  const [scheduleTime, setScheduleTime] = useState('08:00');
  const [publishedSuccess, setPublishedSuccess] = useState(false);

  const lessonTitle = title || 'Bài 05: Nguyên lý phân cấp thị giác trong Mobile UI';
  const chapterTitle = chapter || 'Chương 2 · Quy trình UX Research';
  const lessonType: MockLesson['type'] =
    type === 'reading' || type === 'pdf' ? type : 'video';

  const toggleClass = (classId: string) => {
    setSelectedIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const handlePublish = () => {
    if (selectedIds.length === 0) {
      showPreset('required', 'Vui lòng chọn ít nhất 1 nhóm lớp');
      return;
    }

    const scheduledLabel =
      publishMode === 'schedule' ? `Mở lúc ${scheduleTime} · ${scheduleDate}` : undefined;

    for (const classId of selectedIds) {
      createLesson({
        classId,
        chapterTitle,
        title: lessonTitle,
        type: lessonType,
        scheduledLabel,
      });
    }

    showToast(
      publishMode === 'schedule'
        ? `Đã hẹn giờ mở bài cho ${selectedIds.length} lớp`
        : `Đã đăng bài giảng tới ${selectedIds.length} lớp`,
      'success'
    );
    setPublishedSuccess(true);
  };

  // F066-S: Success state
  if (publishedSuccess) {
    return (
      <ScreenContainer className="bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-full items-center gap-4 rounded-[24px] bg-surface p-6">
            <Image
              source={require('@/assets/figma/icon-check-success.svg')}
              style={{ width: 64, height: 64 }}
              contentFit="contain"
            />

            <View className="items-center gap-1.5">
              <Text className="text-center text-[20px] font-bold text-ink-primary">
                {publishMode === 'schedule'
                  ? 'Đã hẹn giờ đăng bài giảng!'
                  : 'Đăng bài giảng thành công!'}
              </Text>
              <Text className="text-center text-[14px] leading-[20px] text-ink-secondary">
                &ldquo;{lessonTitle}&rdquo; đã được áp dụng cho {selectedIds.length} nhóm lớp.
              </Text>
            </View>

            <View className="w-full gap-2 rounded-[16px] bg-primary-soft p-4">
              <Text className="text-[12px] font-semibold text-primary">THÔNG TIN XUẤT BẢN</Text>
              <Text className="text-[13px] font-semibold text-ink-primary">{chapterTitle}</Text>
              <Text className="text-[12px] text-ink-secondary">
                Trạng thái:{' '}
                {publishMode === 'schedule'
                  ? `Tự động mở lúc ${scheduleTime} ngày ${scheduleDate}`
                  : 'Hiển thị ngay cho sinh viên'}
              </Text>
            </View>

            <View className="w-full gap-2.5 pt-2">
              <Button
                label="Về quản lý bài giảng"
                onPress={() => router.replace(ROUTES.LECTURER_LESSONS.MANAGE)}
              />
              <Button
                variant="outline"
                label="Xem trước như sinh viên"
                onPress={() =>
                  router.push({
                    pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                    params: { title: lessonTitle, chapter: chapterTitle, type: lessonType },
                  })
                }
              />
            </View>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="bg-background">
      {/* Header */}
      <View className="h-12 flex-row items-center gap-2 px-5">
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
        <Text className="text-[16px] font-bold text-ink-primary">Đăng & hẹn giờ bài giảng</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Lesson preview summary */}
        <View className="gap-1.5 rounded-[18px] bg-primary-soft p-4">
          <Badge
            label={lessonType === 'video' ? 'Video' : lessonType === 'pdf' ? 'Slide PDF' : 'Bài đọc'}
            tone="primary"
          />
          <Text className="mt-1 text-[16px] font-bold text-ink-primary">{lessonTitle}</Text>
          <Text className="text-[12px] text-ink-secondary">{chapterTitle}</Text>
        </View>

        {/* Multi-select class groups */}
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] font-bold text-ink-primary">Chọn nhóm lớp áp dụng</Text>
            <Text className="text-[12px] font-semibold text-primary">
              Đã chọn {selectedIds.length}/{activeClasses.length}
            </Text>
          </View>

          {activeClasses.map((cls) => {
            const checked = selectedIds.includes(cls.id);
            return (
              <Pressable
                key={cls.id}
                onPress={() => toggleClass(cls.id)}
                className={cn(
                  'flex-row items-center gap-3 rounded-[14px] border p-3.5',
                  checked ? 'border-primary bg-primary-soft/50' : 'border-border bg-background'
                )}>
                <View
                  className={cn(
                    'h-5 w-5 items-center justify-center rounded-[6px] border',
                    checked ? 'border-primary bg-primary' : 'border-slate-300 bg-surface'
                  )}>
                  {checked ? <Check size={13} color="#ffffff" /> : null}
                </View>
                <View className="flex-1">
                  <Text className="text-[14px] font-bold text-ink-primary">{cls.name}</Text>
                  <Text className="text-[12px] text-ink-secondary">
                    Mã {cls.code} · {cls.studentCount} sinh viên
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Schedule Mode Card */}
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <Text className="text-[15px] font-bold text-ink-primary">Thời điểm xuất bản</Text>

          <Pressable
            onPress={() => setPublishMode('now')}
            className={cn(
              'flex-row items-center gap-3 rounded-[14px] border p-3.5',
              publishMode === 'now'
                ? 'border-primary bg-primary-soft/50'
                : 'border-border bg-background'
            )}>
            <Send size={18} color={NetHocColors.primary} />
            <View className="flex-1">
              <Text className="text-[14px] font-bold text-ink-primary">Đăng ngay bây giờ</Text>
              <Text className="text-[12px] text-ink-secondary">
                Sinh viên có thể học và tải bài ngay lập tức
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setPublishMode('schedule')}
            className={cn(
              'flex-row items-center gap-3 rounded-[14px] border p-3.5',
              publishMode === 'schedule'
                ? 'border-primary bg-primary-soft/50'
                : 'border-border bg-background'
            )}>
            <CalendarClock size={18} color={NetHocColors.primary} />
            <View className="flex-1">
              <Text className="text-[14px] font-bold text-ink-primary">Hẹn giờ mở bài</Text>
              <Text className="text-[12px] text-ink-secondary">
                Bài học hiển thị trạng thái khóa cho đến giờ hẹn
              </Text>
            </View>
          </Pressable>

          {publishMode === 'schedule' ? (
            <View className="flex-row gap-3 pt-1">
              <View className="flex-1">
                <TextField
                  label="Ngày mở bài"
                  value={scheduleDate}
                  onChangeText={setScheduleDate}
                  placeholder="DD/MM/YYYY"
                />
              </View>
              <View className="flex-1">
                <TextField
                  label="Giờ mở bài"
                  value={scheduleTime}
                  onChangeText={setScheduleTime}
                  placeholder="HH:mm"
                />
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom Submit CTA */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          label={publishMode === 'schedule' ? 'Xác nhận hẹn giờ đăng' : 'Đăng bài giảng ngay'}
          onPress={handlePublish}
        />
      </View>
    </ScreenContainer>
  );
}
