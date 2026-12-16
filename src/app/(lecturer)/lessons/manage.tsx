import { useClass, useClasses } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { Action, Result } from '@/components/layout/Resource';
import { Button, SkeletonCard, TextField } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Book, Check, ChevronRight, Folder, PlusCircle } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout';
import { LecturerClassTabs } from '@/features/classes/components/LecturerClassTabs';
import { errorMessage } from '@/services/api/query';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/class-back.svg');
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
  _count?: { lessons: number };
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
  return <ManageLessons key={classId} initialId={classId} />;
}
function ManageLessons({ initialId }: { initialId?: string }) {
  const demo = APP_CONFIG.useMockApi;
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);

  const [selectedCourseId, setSelectedCourseId] = useState(
    demo ? COURSE_OPTIONS[0].id : (initialId ?? ''),
  );
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [demoChapters, setChapters] = useState<ManagedChapter[]>(INITIAL_CHAPTERS);
  const [demoLessons, setLessons] = useState<ManagedLesson[]>(INITIAL_LESSONS);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [actionLesson, setActionLesson] = useState<ManagedLesson | null>(null);
  const [skip, setSkip] = useState(0);
  const [catalogTime, updateCatalogTime] = useState(Date.now);
  useEffect(() => {
    if (demo) return;
    const timer = setInterval(() => updateCatalogTime(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [demo]);
  const [courseSkip, setCourseSkip] = useState(0);
  const owned = useClasses('', courseSkip, undefined, !demo);
  const options = demo
    ? COURSE_OPTIONS
    : (owned.data ?? []).map((c) => ({ id: c.id, label: c.name, empty: false }));
  const selectedCourse = options.find((c) => c.id === selectedCourseId) ?? options[0];
  const classId = demo
    ? (classes.find((c) => c.id === initialId)?.id ?? classes[0]?.id ?? '')
    : selectedCourseId || selectedCourse?.id || '';
  // Include one neighbor on either side for the move menu at a page boundary.
  const start = skip > 0 ? 1 : 0;
  const query = useResource<{
    chapters: ManagedChapter[];
    rows: {
      id: string;
      title: string;
      order: number;
      publishAt: string | null;
      durationSeconds?: number | null;
      chapterId: string;
      kind: 'video' | 'reading' | 'pdf';
      _count: { progress: number };
    }[];
  }>(
    '/classes/' + classId + '/lessons?outline=true&take=52&skip=' + (skip - start),
    !demo && !!classId,
    15000,
  );
  const course = useClass(demo ? '' : classId);
  const currentCourseName = demo
    ? selectedCourse?.label
    : (course.data?.name ?? options.find((c) => c.id === classId)?.label);
  const readonly = !demo && (!course.data || course.data.archived);
  const chapters = demo ? demoChapters : (query.data?.chapters ?? []);
  const pageRows = query.data?.rows ?? [];
  const lessons: ManagedLesson[] = demo
    ? demoLessons
    : pageRows.slice(start, start + 50).map((l) => {
        const status = !l.publishAt
          ? 'draft'
          : Date.parse(l.publishAt) > catalogTime
            ? 'scheduled'
            : 'published';
        const local = l.publishAt
          ? new Date(Date.parse(l.publishAt) + 7 * 3600000).toISOString()
          : '';
        return {
          id: l.id,
          chapterId: l.chapterId,
          title: l.title,
          orderLabel: String(l.order).padStart(2, '0'),
          status,
          formatLabel:
            { video: 'Video', pdf: 'PDF', reading: 'Bài đọc' }[l.kind] +
            (l.kind === 'video' && l.durationSeconds
              ? ' · ' + Math.ceil(l.durationSeconds / 60) + ' phút'
              : ''),
          metaLine:
            status === 'published'
              ? 'Đã xem ' + l._count.progress + '/' + course.data?._count.enrollments + ' sinh viên'
              : status === 'scheduled'
                ? local.slice(11, 16) +
                  ' · ' +
                  local.slice(0, 10).split('-').reverse().join('/') +
                  ' · Chưa đăng'
                : 'Chỉ giảng viên nhìn thấy · Chưa đăng',
        };
      });
  const isEmpty = demo ? selectedCourse?.empty || lessons.length === 0 : !chapters.length;
  const [adding, setAdding] = useState(false);
  const [chapterName, setChapterName] = useState('');
  const add = useWrite('/classes/' + classId + '/chapters', () => {
    setAdding(false);
    setChapterName('');
    setSkip(0);
  });
  const reorder = useWrite(
    '/classes/' + classId + '/lesson-order',
    () => setActionLesson(null),
    'patch',
  );
  const [drag, setDrag] = useState<{ id: string; dy: number } | null>(null);
  const origin = React.useRef(0);
  const heights = React.useRef<Record<string, number>>({});
  function move(kind: 'lesson' | 'chapter', source: string, target?: string) {
    if (!target || source === target || readonly || reorder.isPending) return;
    reorder.mutate({ kind, source, target });
  }
  function grip(kind: 'lesson' | 'chapter', source: string, rows: { id: string }[]) {
    const icon = (
      <Image source={GRIP_ICON} style={{ width: 16, height: 24 }} contentFit="contain" />
    );
    if (demo || readonly || rows.length < 2) return icon;
    const index = rows.findIndex((row) => row.id === source);
    return (
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={'Sắp xếp ' + (kind === 'lesson' ? 'bài ' : 'chương ') + (index + 1)}
        accessibilityActions={[
          { name: 'increment', label: 'Xuống dưới' },
          { name: 'decrement', label: 'Lên trên' },
        ]}
        onAccessibilityAction={(e) =>
          move(kind, source, rows[index + (e.nativeEvent.actionName === 'increment' ? 1 : -1)]?.id)
        }
        hitSlop={4}
        onStartShouldSetResponder={() => !reorder.isPending}
        onResponderGrant={(e) => {
          origin.current = e.nativeEvent.pageY;

          setDrag({ id: source, dy: 0 });
        }}
        onResponderTerminationRequest={() => false}
        onResponderTerminate={() => setDrag(null)}
        onResponderMove={(e) => setDrag({ id: source, dy: e.nativeEvent.pageY - origin.current })}
        onResponderRelease={(e) => {
          setDrag(null);
          const dy = e.nativeEvent.pageY - origin.current;

          if (Math.abs(dy) < 12) return;
          const isLesson = kind === 'lesson';
          const step = dy > 0 ? 1 : -1;
          let distance = Math.abs(dy);
          let target = source;
          for (let i = index + step; i >= 0 && i < rows.length; i += step) {
            const id = rows[i].id;
            const height = heights.current[id] ?? (isLesson ? 84 : 24);
            const span = height + (isLesson ? 8 : 20);
            if (distance < span / 2) break;
            target = id;
            distance -= span;
          }
          move(kind, source, target);
        }}
      >
        <View pointerEvents="none">{icon}</View>
      </View>
    );
  }
  function dragStyle(id: string) {
    return drag?.id === id
      ? { zIndex: 1, opacity: 0.8, transform: [{ translateY: drag.dy }] }
      : undefined;
  }

  const handleTabPress = (tab: (typeof CLASS_TABS)[number]) => {
    if (!classId) return;
    if (tab === 'Bài giảng') return;
    if (tab === 'Bảng tin') {
      router.push({ pathname: ROUTES.LECTURER_CLASS.DETAIL, params: { id: classId } });
      return;
    }
    if (tab === 'Sinh viên') {
      router.push({
        pathname: ROUTES.LECTURER_CLASS.STUDENTS,
        params: { id: classId },
      });
      return;
    }
    router.push({
      pathname: ROUTES.LECTURER_ASSIGNMENTS.LIST,
      params: { classId: classId },
    });
  };

  const handleAddChapter = () => {
    if (!demo) {
      if (!readonly) {
        add.reset();
        setAdding(true);
      }
      return;
    }
    const nextNum = chapters.length + 1;
    setChapters((prev) => [
      ...prev,
      { id: `ch-${Date.now()}`, title: `Chương ${nextNum} · Tích phân và ứng dụng` },
    ]);
    showToast(`Đã thêm Chương ${nextNum}.`, 'success');
  };

  const neighbors = pageRows.filter((row) => row.chapterId === actionLesson?.chapterId);
  const activeIndex = neighbors.findIndex((row) => row.id === actionLesson?.id);
  const handleMoveLesson = (lesson: ManagedLesson, dir: -1 | 1) => {
    if (!demo) {
      move('lesson', lesson.id, neighbors[activeIndex + dir]?.id);
      return;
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
    <ScreenContainer>
      {/* Header */}
      <View className="bg-[#f8fafc] h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          hitSlop={10}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace(ROUTES.LECTURER_TABS.CLASSES)
          }
          className="w-[24px] h-[24px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Bài giảng</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tùy chọn bài giảng"
          hitSlop={10}
          onPress={() => setHeaderMenuOpen(true)}
          className="w-[24px] h-[24px] items-center justify-center"
        >
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 16,
          gap: 20,
        }}
        scrollEnabled={!drag}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[26px] font-semibold text-[#0f172a] leading-[31px]">
          Quản lý bài giảng học phần.
        </Text>

        {/* Course Selector Dropdown (F063 default <-> empty prototype switch) */}
        <View className="gap-2">
          <Text className="text-[13px] leading-5 font-sans text-[#0f172a]">Học phần</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chọn học phần"
            onPress={() => {
              if (!selectedCourseId) setSelectedCourseId(classId);
              setCoursePickerOpen(true);
            }}
            className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-4 flex-row items-center justify-between"
          >
            <Text className="text-[14px] text-[#0f172a]">
              {currentCourseName ?? 'Chọn học phần'}
            </Text>
            <Image
              source={require('@/assets/figma/grades-dropdown.svg')}
              style={{ width: 24, height: 24 }}
            />
          </Pressable>
        </View>

        {/* 4 Underline Class Tabs */}
        <View className="flex-row">
          {CLASS_TABS.map((t) => {
            const active = t === 'Bài giảng';
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                onPress={() => handleTabPress(t)}
                className="flex-1 h-[44px] items-center justify-center relative"
              >
                <Text
                  className={`text-[14px] ${
                    active ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
                  }`}
                >
                  {t}
                </Text>
                <View
                  className={
                    active
                      ? 'absolute bottom-0 left-0 right-0 h-[3px] bg-primary'
                      : 'absolute bottom-0 left-0 right-0 h-[2px] bg-border'
                  }
                />
              </Pressable>
            );
          })}
        </View>

        {reorder.error && (
          <Text accessibilityRole="alert" className="text-danger">
            {errorMessage(reorder.error)}
          </Text>
        )}
        {!demo && course.error ? (
          <Result query={course}>{() => null}</Result>
        ) : !demo && (owned.error || query.error) ? (
          <Result query={query.error ? query : { ...owned, data: undefined }}>{() => null}</Result>
        ) : !demo && (owned.isLoading || query.isLoading || course.isLoading) ? (
          <SkeletonCard />
        ) : !classId ? (
          <Button label="Tạo lớp học" onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)} />
        ) : isEmpty ? (
          /* F063 Empty State matching Figma */
          <View className="pt-10 gap-5">
            <View className="bg-white rounded-[20px] p-6 items-center gap-3.5">
              <View className="w-11 h-11 rounded-[12px] bg-primary-soft items-center justify-center">
                <Book size={24} color={NetHocColors.primary} />
              </View>
              <Text className="text-[18px] leading-[21px] font-semibold text-[#0f172a] w-full text-center">
                Bài giảng đầu tiên của học phần
              </Text>
              <Text className="font-sans text-[14px] text-[#475569] leading-[20px] w-full">
                Tạo chương và thêm video, bài đọc hoặc PDF. Sinh viên sẽ thấy bài sau khi giảng viên
                đăng.
              </Text>
            </View>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: ROUTES.LECTURER_LESSONS.LIBRARY,
                  params: { classId: classId },
                })
              }
            >
              <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                Gợi ý: Dùng lại tài liệu từ{' '}
                <Text className="text-[#2563eb] font-semibold">thư viện</Text> để soạn nhanh hơn.
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
              {readonly ? 'Lớp đã lưu trữ' : 'Giữ biểu tượng ⠿ để kéo, sắp xếp chương và bài.'}
            </Text>

            {/* Chapters & Lessons */}
            <View className="gap-5">
              {chapters.map((chapter) => {
                const chapterLessons = lessons.filter((l) => l.chapterId === chapter.id);
                if (!demo && chapter._count?.lessons && !chapterLessons.length) return null;
                const isCollapsed = Boolean(collapsed[chapter.id]);
                return (
                  <View
                    key={chapter.id}
                    className="gap-2"
                    style={dragStyle(chapter.id)}
                    onLayout={(e) => {
                      heights.current[chapter.id] = e.nativeEvent.layout.height;
                    }}
                  >
                    <View className="flex-row items-center gap-2">
                      {grip('chapter', chapter.id, chapters)}
                      <Pressable
                        onPress={() =>
                          setCollapsed((prev) => ({ ...prev, [chapter.id]: !prev[chapter.id] }))
                        }
                        className="flex-1 flex-row items-center gap-2"
                      >
                        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
                          {chapter.title}
                        </Text>
                        <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                          {chapter._count?.lessons ?? chapterLessons.length} bài
                        </Text>
                        {isCollapsed ? (
                          <ChevronRight size={14} color="#94a3b8" />
                        ) : (
                          <Image
                            source={require('@/assets/figma/grades-dropdown.svg')}
                            style={{ width: 24, height: 24 }}
                          />
                        )}
                      </Pressable>
                    </View>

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
                          <View
                            key={les.id}
                            style={dragStyle(les.id)}
                            onLayout={(e) => {
                              heights.current[les.id] = e.nativeEvent.layout.height;
                            }}
                            className="bg-white rounded-[12px] px-2.5 py-2 min-h-[84px] flex-row items-center gap-2.5"
                          >
                            {grip('lesson', les.id, chapterLessons)}

                            <Pressable
                              className="flex-1 gap-1"
                              onPress={() =>
                                router.push({
                                  pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                                  params: {
                                    id: demo ? '' : les.id,
                                    title: les.title,
                                    courseName: currentCourseName,
                                    chapter: chapter.title,
                                  },
                                })
                              }
                            >
                              <Text className="text-[14px] font-semibold text-[#0f172a]">
                                {demo ? '' : les.orderLabel + '. '}
                                {les.title}
                              </Text>
                              <View className="flex-row items-center gap-2">
                                <View
                                  className="px-2.5 py-1 rounded-full"
                                  style={{ backgroundColor: badgeBg }}
                                >
                                  <Text
                                    className="text-[12px] leading-[17px] font-semibold"
                                    style={{ color: badgeText }}
                                  >
                                    {badgeLabel}
                                  </Text>
                                </View>
                                <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                                  {les.formatLabel}
                                </Text>
                              </View>
                              <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                                {les.metaLine}
                              </Text>
                            </Pressable>

                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={'Thao tác ' + les.title}
                              hitSlop={8}
                              onPress={() => setActionLesson(les)}
                              className="w-6 h-6 items-center justify-center"
                            >
                              <Image
                                source={MORE_ICON}
                                style={{ width: 18, height: 18 }}
                                contentFit="contain"
                              />
                            </Pressable>
                          </View>
                        );
                      })}
                  </View>
                );
              })}
            </View>

            <Pressable disabled={readonly} onPress={handleAddChapter}>
              <Text className="text-[14px] font-semibold text-[#2563eb]">+ Thêm chương</Text>
            </Pressable>
          </>
        )}
        {!demo && skip > 0 && (
          <Button label="Trang trước" variant="ghost" onPress={() => setSkip(skip - 50)} />
        )}
        {!demo &&
          (query.data?.chapters.reduce((n, c) => n + (c._count?.lessons ?? 0), 0) ?? 0) >
            skip + 50 && (
            <Button label="Trang sau" variant="ghost" onPress={() => setSkip(skip + 50)} />
          )}
      </ScrollView>

      {/* Fixed Primary Action Pill */}
      <View className="bg-[#f8fafc] px-5 py-4">
        <Pressable
          accessibilityRole="button"
          disabled={!classId || readonly}
          style={{ opacity: !classId || readonly ? 0.5 : 1 }}
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_LESSONS.CREATE,
              params: { classId: classId },
            })
          }
          className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">+ Tạo bài giảng</Text>
        </Pressable>
      </View>

      <LecturerClassTabs />
      <BottomSheet visible={adding} title="Thêm chương mới" onClose={() => setAdding(false)}>
        <View className="gap-4">
          <TextField
            label="Tên chương"
            accessibilityLabel="Tên chương"
            maxLength={160}
            value={chapterName}
            onChangeText={setChapterName}
          />
          <Action
            label="Thêm chương"
            task={add}
            body={{ title: chapterName.trim() }}
            disabled={!chapterName.trim() || readonly}
          />
        </View>
      </BottomSheet>
      {/* Course Selector BottomSheet */}
      <BottomSheet
        visible={coursePickerOpen}
        scrollable
        title="Chọn học phần"
        onClose={() => setCoursePickerOpen(false)}
      >
        <View className="gap-2">
          {courseSkip > 0 && (
            <Button
              label="Trang trước"
              variant="ghost"
              onPress={() => setCourseSkip(courseSkip - 50)}
            />
          )}
          {owned.error && <Result query={owned}>{() => null}</Result>}
          {options.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => {
                reorder.reset();
                setSkip(0);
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
                <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                  {demo ? (c.empty ? 'Chưa có bài giảng' : '2 chương · 3 bài giảng') : ''}
                </Text>
              </View>
              {selectedCourseId === c.id && <Check size={18} color={NetHocColors.primary} />}
            </Pressable>
          ))}
          {!demo && options.length === 50 && (
            <Button
              label="Trang sau"
              variant="ghost"
              onPress={() => setCourseSkip(courseSkip + 50)}
            />
          )}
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
                params: { classId: classId },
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
            disabled={!classId || readonly}
            style={{ opacity: !classId || readonly ? 0.5 : 1 }}
            onPress={() => {
              setHeaderMenuOpen(false);
              handleAddChapter();
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[12px] bg-[#f8fafc]"
          >
            <PlusCircle size={20} color={NetHocColors.primary} />
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Thêm chương mới</Text>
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
              disabled={readonly}
              style={{ opacity: readonly ? 0.5 : 1 }}
              onPress={() => {
                const t = actionLesson;
                setActionLesson(null);
                router.push({
                  pathname: ROUTES.LECTURER_LESSONS.CREATE,
                  params: { classId, id: demo ? '' : t.id, title: t.title },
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
                  params: { id: demo ? '' : t.id, title: t.title, courseName: currentCourseName },
                });
              }}
              className="p-3.5 rounded-[12px] bg-[#f8fafc]"
            >
              <Text className="text-[14px] font-semibold text-[#0f172a]">
                Xem trước như sinh viên
              </Text>
            </Pressable>
            {!readonly && (
              <>
                {reorder.error && (
                  <Text className="text-danger">{errorMessage(reorder.error)}</Text>
                )}
                <Pressable
                  disabled={!demo && (reorder.isPending || activeIndex <= 0)}
                  onPress={() => handleMoveLesson(actionLesson, -1)}
                  className="p-3.5 rounded-[12px] bg-[#f8fafc]"
                >
                  <Text className="text-[14px] font-semibold text-[#0f172a]">Đẩy lên trên</Text>
                </Pressable>
                <Pressable
                  disabled={
                    !demo &&
                    (reorder.isPending || activeIndex < 0 || activeIndex === neighbors.length - 1)
                  }
                  onPress={() => handleMoveLesson(actionLesson, 1)}
                  className="p-3.5 rounded-[12px] bg-[#f8fafc]"
                >
                  <Text className="text-[14px] font-semibold text-[#0f172a]">Đẩy xuống dưới</Text>
                </Pressable>
              </>
            )}
            {demo && (
              <>
                <Pressable
                  onPress={() => {
                    setLessons((prev) => prev.filter((l) => l.id !== actionLesson.id));
                    setActionLesson(null);
                    showToast('Đã xóa bài giảng.', 'info');
                  }}
                  className="p-3.5 rounded-[12px] bg-[#fee2e2]"
                >
                  <Text className="text-[14px] font-semibold text-[#b91c1c]">Xóa bài giảng</Text>
                </Pressable>
              </>
            )}
          </View>
        )}
      </BottomSheet>
    </ScreenContainer>
  );
}
