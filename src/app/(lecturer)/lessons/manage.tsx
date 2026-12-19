import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  PlusCircle,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { addChapter, moveLesson, useEditable, useLessonOutline } from '@/features/live/lecturer';
import { remote } from '@/features/live/useLive';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');
const GRIP_ICON = require('@/assets/figma/icon-grip-vertical.svg');

interface ManagedLesson {
  id: string;
  chapterId: string;
  orderLabel: string;
  title: string;
  status: 'published' | 'scheduled' | 'draft';
  formatLabel: string;
  metaLine: string;
}

interface ManagedChapter {
  id: string;
  title: string;
}

const COURSE_OPTIONS = [
  { id: 'course-gt1', label: 'Giải tích 1 – Nhóm 02', empty: false },
  { id: 'course-dstt', label: 'Đại số tuyến tính – Nhóm 01', empty: true },
];

const INITIAL_CHAPTERS: ManagedChapter[] = [
  { id: 'ch-1', title: 'Chương 1 · Giới hạn và liên tục' },
  { id: 'ch-2', title: 'Chương 2 · Đạo hàm và vi phân' },
];

const INITIAL_LESSONS: ManagedLesson[] = [
  {
    id: 'ml-1',
    chapterId: 'ch-1',
    orderLabel: '01',
    title: '01. Khái niệm giới hạn dãy số',
    status: 'published',
    formatLabel: 'Video · 15 phút',
    metaLine: 'Đã xem 45/60 sinh viên',
  },
  {
    id: 'ml-2',
    chapterId: 'ch-1',
    orderLabel: '02',
    title: '02. Giới hạn hàm số một biến',
    status: 'scheduled',
    formatLabel: 'Bài đọc',
    metaLine: '07:00 · 20/10/2026 · Chưa đăng',
  },
  {
    id: 'ml-3',
    chapterId: 'ch-2',
    orderLabel: '03',
    title: '03. Định nghĩa đạo hàm',
    status: 'draft',
    formatLabel: 'Video · 20 phút',
    metaLine: 'Chỉ giảng viên nhìn thấy · Chưa đăng',
  },
];

const CLASS_TABS = ['Bảng tin', 'Bài giảng', 'Bài tập', 'Sinh viên'] as const;

export default function LecturerLessonsManageScreen() {
  const { classId } = useLocalSearchParams<{ classId?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);

  const cls = useMemo(
    () => classes.find((c) => c.id === classId) ?? classes[0],
    [classes, classId]
  );

  const live = !APP_CONFIG.useMockApi;
  // Live mode lists the lecturer's own classes as "courses".
  const courseOptions = live
    ? classes
        .filter((c) => c.status === 'active')
        .map((c) => ({ id: c.id, label: `${c.name} · ${c.code}`, empty: false }))
    : COURSE_OPTIONS;
  const [pickedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const selectedCourseId = pickedCourseId ?? (live ? (cls?.id ?? '') : COURSE_OPTIONS[0].id);
  const outline = useLessonOutline(live ? selectedCourseId || undefined : undefined, {
    chapters: INITIAL_CHAPTERS,
    lessons: INITIAL_LESSONS,
  });
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [chapters, setChapters] = useEditable<ManagedChapter[]>(outline.data.chapters);
  const [lessons, setLessons] = useEditable<ManagedLesson[]>(outline.data.lessons);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [actionLesson, setActionLesson] = useState<ManagedLesson | null>(null);

  const selectedCourse = courseOptions.find((c) => c.id === selectedCourseId) ??
    courseOptions[0] ?? { id: '', label: 'Chưa có lớp', empty: true };
  const isEmpty = selectedCourse.empty || lessons.length === 0;

  const handleTabPress = (tab: (typeof CLASS_TABS)[number]) => {
    if (tab === 'Bài giảng') return;
    if (tab === 'Bảng tin') {
      router.push({ pathname: ROUTES.LECTURER_CLASS.DETAIL, params: { id: cls?.id ?? 'cls-ux01' } });
      return;
    }
    if (tab === 'Sinh viên') {
      router.push({
        pathname: ROUTES.LECTURER_CLASS.STUDENTS,
        params: { id: cls?.id ?? 'cls-ux01' },
      });
      return;
    }
    router.push({
      pathname: ROUTES.LECTURER_ASSIGNMENTS.LIST,
      params: { classId: cls?.id ?? 'cls-ux01' },
    });
  };

  const handleAddChapter = () => {
    const nextNum = chapters.length + 1;
    const chapterTitle = live ? `Chương mới ${nextNum}` : 'Tích phân và ứng dụng';
    setChapters((prev) => [
      ...prev,
      { id: `ch-${Date.now()}`, title: `Chương ${nextNum} · ${chapterTitle}` },
    ]);
    showToast(`Đã thêm Chương ${nextNum}.`, 'success');
    remote(() => addChapter(selectedCourseId, chapterTitle), 'Không thêm được chương.', outline.reload);
  };

  const handleMoveLesson = (lesson: ManagedLesson, dir: -1 | 1) => {
    if (live) {
      const siblings = lessons.filter((l) => l.chapterId === lesson.chapterId);
      const neighbour = siblings[siblings.findIndex((l) => l.id === lesson.id) + dir];
      if (!neighbour) {
        showToast('Chỉ đổi thứ tự được trong cùng một chương.', 'info');
        setActionLesson(null);
        return;
      }
      remote(() => moveLesson(selectedCourseId, lesson.id, neighbour.id), 'Không đổi được thứ tự.', outline.reload);
    }
    setLessons((prev) => {
      const idx = prev.findIndex((l) => l.id === lesson.id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [removed] = copy.splice(idx, 1);
      copy.splice(target, 0, removed);
      return copy;
    });
    setActionLesson(null);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="bg-[#f8fafc] h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Bài giảng</Text>
        <Pressable
          onPress={() => setHeaderMenuOpen(true)}
          className="w-[44px] h-[44px] items-center justify-center"
        >
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 110, gap: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[26px] font-bold text-[#0f172a] leading-[32px]">
          Quản lý bài giảng học phần.
        </Text>

        {/* Course Selector Dropdown (F063 default <-> empty prototype switch) */}
        <View className="gap-1.5">
          <Text className="text-[13px] text-[#0f172a]">Học phần</Text>
          <Pressable
            onPress={() => setCoursePickerOpen(true)}
            className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-4 flex-row items-center justify-between"
          >
            <Text className="text-[14px] text-[#0f172a]">{selectedCourse.label}</Text>
            <ChevronDown size={16} color="#94a3b8" />
          </Pressable>
        </View>

        {/* 4 Underline Class Tabs */}
        <View className="flex-row border-b border-[#e2e8f0]">
          {CLASS_TABS.map((t) => {
            const active = t === 'Bài giảng';
            return (
              <Pressable
                key={t}
                onPress={() => handleTabPress(t)}
                className="flex-1 h-[44px] items-center justify-center relative"
              >
                <Text
                  className={`text-[13px] ${
                    active ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
                  }`}
                >
                  {t}
                </Text>
                {active && (
                  <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
                )}
              </Pressable>
            );
          })}
        </View>

        {isEmpty ? (
          /* F063 Empty State matching Figma */
          <View className="pt-8 gap-5">
            <View className="bg-white rounded-[16px] p-6 items-center gap-3">
              <View className="w-[44px] h-[44px] rounded-[12px] bg-[#dbeafe] items-center justify-center">
                <BookOpen size={22} color={NetHocColors.primary} />
              </View>
              <Text className="text-[18px] font-bold text-[#0f172a] w-full text-center">
                Bài giảng đầu tiên của học phần
              </Text>
              <Text className="text-[14px] text-[#475569] leading-[20px] w-full text-center">
                Tạo chương và thêm video, bài đọc hoặc PDF. Sinh viên sẽ thấy bài sau khi giảng
                viên đăng.
              </Text>
            </View>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: ROUTES.LECTURER_LESSONS.LIBRARY,
                  params: { classId: cls?.id ?? 'cls-ux01' },
                })
              }
            >
              <Text className="text-[12px] text-[#475569]">
                Gợi ý: Dùng lại tài liệu từ{' '}
                <Text className="text-[#2563eb] font-semibold">thư viện</Text> để soạn nhanh hơn.
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text className="text-[12px] text-[#475569]">
              Giữ biểu tượng ⠿ để kéo, sắp xếp chương và bài.
            </Text>

            {/* Chapters & Lessons */}
            <View className="gap-5">
              {chapters.map((chapter) => {
                const chapterLessons = lessons.filter((l) => l.chapterId === chapter.id);
                const isCollapsed = Boolean(collapsed[chapter.id]);
                return (
                  <View key={chapter.id} className="gap-2">
                    <Pressable
                      onPress={() =>
                        setCollapsed((prev) => ({ ...prev, [chapter.id]: !prev[chapter.id] }))
                      }
                      className="flex-row items-center gap-2 py-1"
                    >
                      <Image source={GRIP_ICON} style={{ width: 16, height: 24 }} contentFit="contain" />
                      <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
                        {chapter.title}
                      </Text>
                      <Text className="text-[12px] text-[#475569]">
                        {chapterLessons.length} bài
                      </Text>
                      {isCollapsed ? (
                        <ChevronRight size={14} color="#94a3b8" />
                      ) : (
                        <ChevronDown size={14} color="#94a3b8" />
                      )}
                    </Pressable>

                    {!isCollapsed &&
                      chapterLessons.map((les) => {
                        const badgeBg =
                          les.status === 'published'
                            ? '#dcfce7'
                            : les.status === 'scheduled'
                              ? '#fef3c7'
                              : '#f1f5f9';
                        const badgeText =
                          les.status === 'published'
                            ? '#15803d'
                            : les.status === 'scheduled'
                              ? '#a45309'
                              : '#475569';
                        const badgeLabel =
                          les.status === 'published'
                            ? 'Đã đăng'
                            : les.status === 'scheduled'
                              ? 'Hẹn giờ'
                              : 'Nháp';

                        return (
                          <Pressable
                            key={les.id}
                            onPress={() =>
                              router.push({
                                pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                                params: {
                                  title: les.title,
                                  courseName: selectedCourse.label,
                                  chapter: chapter.title,
                                },
                              })
                            }
                            className="bg-white rounded-[12px] px-2.5 py-2.5 flex-row items-center gap-2.5"
                          >
                            <Image source={GRIP_ICON} style={{ width: 16, height: 24 }} contentFit="contain" />

                            <View className="flex-1 gap-1">
                              <Text className="text-[14px] font-semibold text-[#0f172a]">
                                {les.title}
                              </Text>
                              <View className="flex-row items-center gap-2">
                                <View
                                  className="px-2 py-0.5 rounded-full"
                                  style={{ backgroundColor: badgeBg }}
                                >
                                  <Text
                                    className="text-[12px] font-semibold"
                                    style={{ color: badgeText }}
                                  >
                                    {badgeLabel}
                                  </Text>
                                </View>
                                <Text className="text-[12px] text-[#475569]">
                                  {les.formatLabel}
                                </Text>
                              </View>
                              <Text className="text-[12px] text-[#475569]">{les.metaLine}</Text>
                            </View>

                            <Pressable
                              onPress={() => setActionLesson(les)}
                              className="w-8 h-8 items-center justify-center"
                            >
                              <Image source={MORE_ICON} style={{ width: 18, height: 18 }} contentFit="contain" />
                            </Pressable>
                          </Pressable>
                        );
                      })}
                  </View>
                );
              })}
            </View>

            <Pressable onPress={handleAddChapter}>
              <Text className="text-[14px] font-semibold text-[#2563eb]">+ Thêm chương</Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      {/* Fixed Primary Action Pill */}
      <View className="bg-[#f8fafc] px-5 py-4">
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_LESSONS.CREATE,
              params: { classId: cls?.id ?? 'cls-ux01' },
            })
          }
          className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">+ Tạo bài giảng</Text>
        </Pressable>
      </View>

      {/* Course Selector BottomSheet */}
      <BottomSheet
        visible={coursePickerOpen}
        title="Chọn học phần"
        onClose={() => setCoursePickerOpen(false)}
      >
        <View className="gap-2">
          {courseOptions.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => {
                setSelectedCourseId(c.id);
                setCoursePickerOpen(false);
              }}
              className={`p-3.5 rounded-[12px] border flex-row items-center justify-between ${
                selectedCourseId === c.id
                  ? 'bg-[#dbeafe] border-[#2563eb]'
                  : 'bg-white border-[#e2e8f0]'
              }`}
            >
              <View>
                <Text className="text-[14px] font-semibold text-[#0f172a]">{c.label}</Text>
                <Text className="text-[12px] text-[#475569]">
                  {c.empty ? 'Chưa có bài giảng (xem trạng thái rỗng)' : '2 chương · 3 bài giảng'}
                </Text>
              </View>
              {selectedCourseId === c.id && (
                <Check size={18} color={NetHocColors.primary} />
              )}
            </Pressable>
          ))}
        </View>
      </BottomSheet>

      {/* Header More Actions Sheet (includes F068 Library navigation from prototype) */}
      <BottomSheet
        visible={headerMenuOpen}
        title="Tùy chọn bài giảng"
        onClose={() => setHeaderMenuOpen(false)}
      >
        <View className="gap-2">
          <Pressable
            onPress={() => {
              setHeaderMenuOpen(false);
              router.push({
                pathname: ROUTES.LECTURER_LESSONS.LIBRARY,
                params: { classId: cls?.id ?? 'cls-ux01' },
              });
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[12px] bg-[#f8fafc]"
          >
            <Folder size={20} color={NetHocColors.primary} />
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              Thư viện tài liệu
            </Text>
            <ChevronRight size={18} color={NetHocColors.textSecondary} />
          </Pressable>
          <Pressable
            onPress={() => {
              setHeaderMenuOpen(false);
              handleAddChapter();
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[12px] bg-[#f8fafc]"
          >
            <PlusCircle size={20} color={NetHocColors.primary} />
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              Thêm chương mới
            </Text>
          </Pressable>
        </View>
      </BottomSheet>

      {/* Lesson Row Options Sheet */}
      <BottomSheet
        visible={actionLesson !== null}
        title={actionLesson?.title ?? 'Thao tác bài giảng'}
        onClose={() => setActionLesson(null)}
      >
        {actionLesson && (
          <View className="gap-2">
            <Pressable
              onPress={() => {
                const t = actionLesson;
                setActionLesson(null);
                router.push({
                  pathname: ROUTES.LECTURER_LESSONS.CREATE,
                  params: { classId: cls?.id ?? 'cls-ux01', title: t.title },
                });
              }}
              className="p-3.5 rounded-[12px] bg-[#f8fafc]"
            >
              <Text className="text-[14px] font-semibold text-[#0f172a]">Chỉnh sửa bài giảng</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                const t = actionLesson;
                setActionLesson(null);
                router.push({
                  pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                  params: { title: t.title, courseName: selectedCourse.label },
                });
              }}
              className="p-3.5 rounded-[12px] bg-[#f8fafc]"
            >
              <Text className="text-[14px] font-semibold text-[#0f172a]">
                Xem trước như sinh viên
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleMoveLesson(actionLesson, -1)}
              className="p-3.5 rounded-[12px] bg-[#f8fafc]"
            >
              <Text className="text-[14px] font-semibold text-[#0f172a]">Đẩy lên trên</Text>
            </Pressable>
            <Pressable
              onPress={() => handleMoveLesson(actionLesson, 1)}
              className="p-3.5 rounded-[12px] bg-[#f8fafc]"
            >
              <Text className="text-[14px] font-semibold text-[#0f172a]">Đẩy xuống dưới</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (live) {
                  // The API has no lesson deletion; drafts stay hidden from students.
                  showToast('Máy chủ chưa hỗ trợ xoá bài giảng. Hãy để bài ở dạng bản nháp.', 'info');
                  setActionLesson(null);
                  return;
                }
                setLessons((prev) => prev.filter((l) => l.id !== actionLesson.id));
                setActionLesson(null);
                showToast('Đã xóa bài giảng.', 'info');
              }}
              className="p-3.5 rounded-[12px] bg-[#fee2e2]"
            >
              <Text className="text-[14px] font-semibold text-[#b91c1c]">Xóa bài giảng</Text>
            </Pressable>
          </View>
        )}
      </BottomSheet>
    </SafeAreaView>
  );
}
