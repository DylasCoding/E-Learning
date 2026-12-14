import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  ChevronDown,
  Eye,
  FileText,
  FolderOpen,
  GripVertical,
  MoreVertical,
  PlayCircle,
  Plus,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, BottomSheet, Button, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { type MockLesson, useMockDbStore } from '@/mocks';
import { cn } from '@/utils';

type LessonStatusFilter = 'all' | 'published' | 'scheduled' | 'draft';

interface LecturerLessonItem {
  id: string;
  chapterTitle: string;
  title: string;
  type: MockLesson['type'];
  durationLabel: string;
  publishState: 'published' | 'scheduled' | 'draft';
  scheduleNote?: string;
}

/**
 * F063 — Quản lý bài giảng khớp Figma node 759:21457
 */
export default function LecturerManageLessonsScreen() {
  const classes = useMockDbStore((s) => s.classes);
  const storeLessons = useMockDbStore((s) => s.lessons);

  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === 'active'),
    [classes]
  );

  const [selectedClassId, setSelectedClassId] = useState(
    activeClasses[0]?.id ?? classes[0]?.id ?? 'cls-ux01'
  );
  const [statusFilter, setStatusFilter] = useState<LessonStatusFilter>('all');
  const [showClassSheet, setShowClassSheet] = useState(false);
  const [showMenuSheet, setShowMenuSheet] = useState(false);

  const selectedClass =
    classes.find((c) => c.id === selectedClassId) ?? activeClasses[0] ?? classes[0];

  const mappedLessons = useMemo<LecturerLessonItem[]>(() => {
    const classStoreLessons = storeLessons.filter((l) => l.classId === selectedClass.id);
    const items: LecturerLessonItem[] = classStoreLessons.map((l) => {
      const mins = Math.max(1, Math.round(l.durationSeconds / 60));
      const publishState: LecturerLessonItem['publishState'] = l.unlockAtLabel
        ? 'scheduled'
        : 'published';
      return {
        id: l.id,
        chapterTitle: l.chapterTitle,
        title: l.title,
        type: l.type,
        durationLabel:
          l.type === 'video'
            ? `Video · ${mins} phút`
            : l.type === 'pdf'
              ? 'Slide PDF'
              : `Bài đọc · ${mins} phút`,
        publishState,
        scheduleNote: l.unlockAtLabel,
      };
    });

    // Include one realistic draft item for UX01 so all 3 Figma badges (Đã đăng / Hẹn giờ / Nháp) are visible
    if (selectedClass.id === 'cls-ux01') {
      items.push({
        id: 'les-draft-1',
        chapterTitle: 'Chương 2 · Quy trình UX Research',
        title: 'Bài 05: Thực hành tổng hợp Persona & Empathy Map',
        type: 'reading',
        durationLabel: 'Bài đọc · Đang soạn',
        publishState: 'draft',
      });
    }

    return items;
  }, [storeLessons, selectedClass.id]);

  const filteredLessons = useMemo(() => {
    if (statusFilter === 'all') return mappedLessons;
    return mappedLessons.filter((l) => l.publishState === statusFilter);
  }, [mappedLessons, statusFilter]);

  const chapters = useMemo(() => {
    const map = new Map<string, LecturerLessonItem[]>();
    for (const item of filteredLessons) {
      const existing = map.get(item.chapterTitle) ?? [];
      existing.push(item);
      map.set(item.chapterTitle, existing);
    }
    return Array.from(map.entries());
  }, [filteredLessons]);

  const renderPublishBadge = (state: LecturerLessonItem['publishState']) => {
    if (state === 'published') return <Badge label="Đã đăng" tone="success" />;
    if (state === 'scheduled') return <Badge label="Hẹn giờ" tone="warning" />;
    return <Badge label="Nháp" tone="neutral" />;
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Header matching Figma F063 */}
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
          <Text className="text-[16px] font-bold text-ink-primary">Quản lý bài giảng</Text>
        </View>

        <Pressable
          onPress={() => setShowMenuSheet(true)}
          hitSlop={10}
          className="h-9 w-9 items-center justify-center">
          <MoreVertical size={20} color={NetHocColors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 28, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Title + Course Dropdown */}
        <View className="gap-3 px-5 pt-1">
          <Text className="text-[22px] font-bold leading-[28px] text-ink-primary">
            Quản lý bài giảng học phần.
          </Text>

          <Pressable
            onPress={() => setShowClassSheet(true)}
            className="flex-row items-center justify-between rounded-[14px] bg-surface px-4 py-3">
            <View className="flex-1 pr-2">
              <Text className="text-[11px] font-semibold text-ink-secondary">HỌC PHẦN</Text>
              <Text className="text-[14px] font-bold text-ink-primary" numberOfLines={1}>
                {selectedClass.name}
              </Text>
            </View>
            <ChevronDown size={18} color={NetHocColors.textSecondary} />
          </Pressable>
        </View>

        {/* Underline Filter Tabs matching Figma F063 */}
        <View className="flex-row border-b border-border px-5">
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'published', label: 'Đã đăng' },
              { key: 'scheduled', label: 'Hẹn giờ' },
              { key: 'draft', label: 'Nháp' },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setStatusFilter(tab.key)}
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

        {/* Reorder hint bar */}
        <View className="mx-5 flex-row items-center justify-between rounded-[12px] bg-primary-soft px-3.5 py-2.5">
          <View className="flex-row items-center gap-2">
            <GripVertical size={15} color={NetHocColors.primary} />
            <Text className="text-[12px] font-medium text-primary">
              Giữ biểu tượng ⋮⋮ để sắp xếp thứ tự bài giảng
            </Text>
          </View>
          <Pressable onPress={() => router.push(ROUTES.LECTURER_LESSONS.LIBRARY)}>
            <Text className="text-[12px] font-bold text-primary">Thư viện</Text>
          </Pressable>
        </View>

        {/* Chapters & Lessons */}
        <View className="gap-5 px-5">
          {chapters.length === 0 ? (
            <EmptyState
              title="Chưa có bài giảng nào"
              description="Tạo bài giảng mới hoặc chọn học phần khác để quản lý nội dung."
              actionLabel="+ Tạo bài giảng"
              onAction={() => router.push(ROUTES.LECTURER_LESSONS.CREATE)}
            />
          ) : (
            chapters.map(([chapterTitle, items]) => (
              <View key={chapterTitle} className="gap-2.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[14px] font-bold text-ink-primary">{chapterTitle}</Text>
                  <Text className="text-[12px] font-medium text-ink-secondary">
                    {items.length} bài
                  </Text>
                </View>

                <View className="gap-2.5">
                  {items.map((lesson) => (
                    <Pressable
                      key={lesson.id}
                      onPress={() =>
                        router.push({
                          pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                          params: {
                            title: lesson.title,
                            chapter: lesson.chapterTitle,
                            type: lesson.type,
                          },
                        })
                      }
                      className="flex-row items-center gap-3 rounded-[18px] bg-surface p-4 active:opacity-80">
                      <GripVertical size={18} color="#94a3b8" />

                      <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-primary-soft">
                        {lesson.type === 'video' ? (
                          <PlayCircle size={20} color={NetHocColors.primary} />
                        ) : (
                          <FileText size={20} color={NetHocColors.primary} />
                        )}
                      </View>

                      <View className="flex-1 gap-1">
                        <Text
                          className="text-[14px] font-bold leading-[19px] text-ink-primary"
                          numberOfLines={2}>
                          {lesson.title}
                        </Text>
                        <View className="flex-row flex-wrap items-center gap-2">
                          <Text className="text-[12px] text-ink-secondary">
                            {lesson.durationLabel}
                          </Text>
                          {lesson.scheduleNote ? (
                            <Text className="text-[11px] font-medium text-[#a45309]">
                              · {lesson.scheduleNote}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      <View className="items-end gap-1.5">
                        {renderPublishBadge(lesson.publishState)}
                        <Eye size={15} color={NetHocColors.textSecondary} />
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Bottom Sticky CTA matching Figma F063 */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          label="Tạo bài giảng"
          leftIcon={<Plus size={18} color="#ffffff" />}
          onPress={() => router.push(ROUTES.LECTURER_LESSONS.CREATE)}
        />
      </View>

      {/* Course Selector BottomSheet */}
      <BottomSheet
        visible={showClassSheet}
        title="Chọn học phần"
        onClose={() => setShowClassSheet(false)}>
        <View className="gap-2.5 pb-4">
          {classes.map((c) => {
            const selected = c.id === selectedClass.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => {
                  setSelectedClassId(c.id);
                  setShowClassSheet(false);
                }}
                className={cn(
                  'rounded-[14px] border p-3.5',
                  selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface'
                )}>
                <Text className="text-[14px] font-bold text-ink-primary">{c.name}</Text>
                <Text className="mt-0.5 text-[12px] text-ink-secondary">
                  Mã {c.code} · {c.semester}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      {/* Overflow Menu BottomSheet */}
      <BottomSheet
        visible={showMenuSheet}
        title="Tùy chọn bài giảng"
        onClose={() => setShowMenuSheet(false)}>
        <View className="gap-2 pb-4">
          <Pressable
            onPress={() => {
              setShowMenuSheet(false);
              router.push(ROUTES.LECTURER_LESSONS.LIBRARY);
            }}
            className="flex-row items-center gap-3 rounded-[14px] bg-background p-4">
            <FolderOpen size={20} color={NetHocColors.primary} />
            <View className="flex-1">
              <Text className="text-[14px] font-bold text-ink-primary">Thư viện tài liệu</Text>
              <Text className="text-[12px] text-ink-secondary">
                Quản lý slide, video và biểu mẫu dùng chung
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              setShowMenuSheet(false);
              router.push(ROUTES.LECTURER_LESSONS.CREATE);
            }}
            className="flex-row items-center gap-3 rounded-[14px] bg-background p-4">
            <Plus size={20} color={NetHocColors.primary} />
            <View className="flex-1">
              <Text className="text-[14px] font-bold text-ink-primary">Soạn bài giảng mới</Text>
              <Text className="text-[12px] text-ink-secondary">
                Tạo nội dung video, bài đọc hoặc đính kèm PDF
              </Text>
            </View>
          </Pressable>
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
