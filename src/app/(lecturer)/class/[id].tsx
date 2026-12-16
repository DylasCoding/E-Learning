import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Result } from '@/components/layout/Resource';
import { courseTitle, useClass } from '@/features/classes/services';
import { ClassCover } from '@/features/classes/components/ClassCover';
import { Comments } from '@/features/classes/components/Content';
import { LecturerClassTabs } from '@/features/classes/components/LecturerClassTabs';
import { useResource } from '@/services/api/resources';
import { useToastStore } from '@/store';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  FileText,
  Settings,
  Users,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Platform, Share, Pressable, ScrollView, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';

const CLASS_COVER = require('../../../../assets/figma/lecturer-class-cover.png');
const BACK_ICON = require('../../../../assets/figma/class-back.svg');
const MORE_ICON = require('../../../../assets/figma/icon-more-vertical.svg');

type ClassTab = 'feed' | 'lessons' | 'assignments' | 'students' | 'grades';

const CLASS_TABS: { key: ClassTab; label: string }[] = [
  { key: 'feed', label: 'Bảng tin' },
  { key: 'lessons', label: 'Bài giảng' },
  { key: 'assignments', label: 'Bài tập' },
  { key: 'students', label: 'Sinh viên' },
  { key: 'grades', label: 'Điểm' },
];

export default function LecturerClassDetailScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <SavedBoard />;
}

function SavedBoard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = useClass(id);
  return <ScreenContainer className="bg-white">
    <Result query={course}>{(c) => <ClassBoard cls={{ ...c, studentCount: c._count.enrollments }} />}</Result>
  </ScreenContainer>;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);



  const cls = useMemo(
    () => classes.find((c) => c.id === id) ?? classes[0],
    [classes, id]
  );

  const classAnnouncements = useMemo(() => {
    const list = announcements.filter((a) => a.classId === cls?.id);
    if (list.length > 0) return list;
    return [
      {
        id: 'ann-demo-1',
        classId: cls?.id ?? 'cls-ux01',
        authorName: cls?.lecturerName ?? 'ThS. Trần Quốc Bảo',
        authorRole: 'lecturer' as const,
        title: 'Lịch kiểm tra giữa kỳ',
        content:
          'Thứ Sáu 16/10, lớp kiểm tra giữa kỳ nội dung Chương 1–2. Các em ôn bài kỹ trước khi vào lớp nhé!',
        createdAt: 'Hôm nay, 07:00',
        pinned: true,
        comments: Array.from({ length: 6 }, (_, i) => ({
          id: `c-${i}`,
          authorName: 'SV',
          content: '',
          createdAt: '',
        })),
      },
      {
        id: 'ann-demo-2',
        classId: cls?.id ?? 'cls-ux01',
        authorName: cls?.lecturerName ?? 'ThS. Trần Quốc Bảo',
        authorRole: 'lecturer' as const,
        title: 'Tài liệu ôn tập đã sẵn sàng',
        content:
          'Thầy đã thêm tài liệu hướng dẫn thực hành ở mục Bài giảng. Các em xem trước để cùng trao đổi vào tiết tới.',
        createdAt: 'Hôm qua, 16:30',
        pinned: false,
        comments: Array.from({ length: 4 }, (_, i) => ({
          id: `c2-${i}`,
          authorName: 'SV',
          content: '',
          createdAt: '',
        })),
      },
    ];
  }, [announcements, cls?.id, cls?.lecturerName]);

  if (!cls) return null;
  return <ScreenContainer className="bg-white"><ClassBoard cls={cls} demoPosts={classAnnouncements.map((ann, i) => ({
    ...ann, commentCount: ann.comments.length, seenCount: Math.max(0, cls.studentCount - (i ? 8 : 2)),
  }))} /></ScreenContainer>;
}

type Post = {
  id: string; authorName: string; createdAt: string; title: string; content: string;
  recipientIds?: string[]; pinned?: boolean; commentCount: number; seenCount: number;
};
type BoardClass = {
  id: string; name: string; code: string; lecturerName?: string; lecturer?: { fullName: string };
  studentCount: number; courseCode?: string; coverId?: string | null; archived?: boolean;
};

function postDate(value: string, now: number) {
  const date = new Date(value);
  const day = (time: number) => Math.floor((time + 7 * 3600000) / 86400000);
  const age = day(now) - day(date.getTime());
  const timeZone = 'Asia/Ho_Chi_Minh';
  const label = age === 0 ? 'Hôm nay' : age === 1 ? 'Hôm qua' : date.toLocaleDateString('vi-VN', { timeZone });
  const time = date.toLocaleTimeString('vi-VN', { timeZone, hour: '2-digit', minute: '2-digit' });
  return (date.getTime() > now ? 'Hẹn giờ · ' : '') + label + ', ' + time;
}

function ClassBoard({ cls, demoPosts }: { cls: BoardClass; demoPosts?: Post[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [skip, setSkip] = useState(0);
  const show = useToastStore((s) => s.show);
  const posts = useResource<{
    id: string; title: string; content: string; pinned: boolean; publishAt: string;
    recipientIds: string[]; _count: { comments: number; reads: number };
  }[]>('/classes/' + cls.id + '/announcements?skip=' + skip, !demoPosts, 30000);
  const classAnnouncements: Post[] = demoPosts ?? (posts.data ?? []).map((post) => ({
    ...post, authorName: cls.lecturer?.fullName ?? '',
    createdAt: postDate(post.publishAt, posts.dataUpdatedAt),
    commentCount: post._count.comments, seenCount: post._count.reads,
  }));
  const share = async () => {
    try {
      if (Platform.OS !== 'web') await Share.share({ message: cls.code });
      else if (navigator.share) await navigator.share({ text: cls.code });
      else if (await Clipboard.setStringAsync(cls.code)) show('Đã sao chép mã lớp.', 'success');
      else throw Error();
    } catch {
      show('Không thể chia sẻ mã lớp.', 'error');
    }
  };

  const handleTabPress = (tab: ClassTab) => {
    if (tab === 'feed') {
      if (!demoPosts) void posts.refetch();
      return;
    }
    if (tab === 'lessons') {
      router.push({ pathname: ROUTES.LECTURER_LESSONS.MANAGE, params: { classId: cls.id } });
      return;
    }
    if (tab === 'students') {
      router.push({ pathname: ROUTES.LECTURER_CLASS.STUDENTS, params: { id: cls.id } });
      return;
    }
    if (tab === 'assignments') {
      router.push({ pathname: ROUTES.LECTURER_ASSIGNMENTS.LIST, params: { classId: cls.id } });
      return;
    }
    router.push({ pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADEBOOK, params: { id: cls.id } });
  };

  return (
    <>
      {/* Teacher Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          Lớp học của tôi
        </Text>
        <Pressable
          accessibilityLabel="Tùy chọn lớp"
          onPress={() => setMenuOpen(true)}
          className="w-[44px] h-[44px] items-center justify-center"
        >
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Class Identity + Quick Actions */}
        <View className="p-5 gap-3">
          {/* Course Hero */}
          <View className="h-[172px] rounded-[20px] overflow-hidden bg-[#dbeafe] relative">
            <ClassCover coverId={cls.coverId}
              source={CLASS_COVER}
              style={{ width: '100%', height: '100%', position: 'absolute' }}
              contentFit="cover"
            />
            <View className="bg-[#dbeafe] w-[184px] h-full pl-5 pr-3 pt-6 justify-between rounded-r-[20px]">
              <View className="self-start bg-[#7dd3fc] px-3 py-1.5 rounded-full">
                <Text className="text-[12px] font-bold text-[#0f172a]">
                  {cls.studentCount} sinh viên
                </Text>
              </View>
              <Text
                className="text-[24px] font-bold text-[#0f172a] leading-[34px]"
                numberOfLines={3}
              >
                {courseTitle(cls)}
              </Text>
            </View>
          </View>

          {/* 3 Quick Actions */}
          <View className="flex-row gap-2.5">
            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.LECTURER_CLASS.ATTENDANCE, params: { id: cls.id } })
              }
              accessibilityRole="button"
              className="flex-1 h-[48px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#2563eb]">Điểm danh</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.LECTURER_REPORTS.OVERVIEW, params: { id: cls.id } })
              }
              accessibilityRole="button"
              className="flex-1 h-[48px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#2563eb]">Báo cáo</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push({ pathname: ROUTES.SHARED.QA_LIST, params: { classId: cls.id } })}
              accessibilityRole="button"
              className="flex-1 h-[48px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#2563eb]">Hỏi đáp</Text>
            </Pressable>
          </View>
        </View>

        {/* 5 Underline Class Tabs */}
        <View className="flex-row border-b border-[#e2e8f0] bg-[#f8fafc]">
          {CLASS_TABS.map((t) => {
            const active = t.key === 'feed';
            return (
              <Pressable
                key={t.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => handleTabPress(t.key)}
                className="flex-1 h-[54px] items-center justify-center relative"
              >
                <Text
                  className={`text-[14px] ${
                    active ? 'text-[#2563eb] font-medium' : 'text-[#475569]'
                  }`}
                  numberOfLines={1}
                >
                  {t.label}
                </Text>
                {active && (
                  <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb] rounded-full" />
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Class Feed */}
        <View className="px-5 pt-[18px] pb-6 gap-3">
          {cls.archived && <Text className="text-ink-secondary">Đã lưu trữ</Text>}
          {!demoPosts && <Result query={posts} empty="Lớp chưa có thông báo">{() => null}</Result>}
          {classAnnouncements.map((ann) => {
            const isPinned = Boolean(ann.pinned);
            return (
              <View key={ann.id} className="gap-2">
                <Pressable className="gap-2" disabled={!!demoPosts}
                  onPress={() => setSelected(selected === ann.id ? '' : ann.id)}>
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                    {ann.authorName} · {ann.createdAt}
                  </Text>
                  {isPinned && (
                    <Text className="text-[12px] font-bold text-[#2563eb]">Đã ghim</Text>
                  )}
                </View>

                <View
                  className={`rounded-[20px] min-h-[150px] p-5 flex-row items-center gap-3 ${
                    isPinned ? 'bg-[#dbeafe]' : 'bg-white'
                  }`}
                >
                  <View className="flex-1 gap-1.5">
                    <Text className="text-[17px] font-semibold text-[#0f172a] leading-[22px]">
                      {ann.title}
                    </Text>
                    <Text className="font-sans text-[14px] text-[#475569] leading-[20px]" numberOfLines={4}>
                      {ann.content}
                    </Text>
                  </View>

                  {isPinned && (
                    <Image source={require('@/assets/figma/board-illustration.png')} style={{ width: 100, height: 96 }} />
                  )}
                </View>

                <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
                  Đã xem {ann.seenCount}/{ann.recipientIds?.length || cls.studentCount} · {ann.commentCount} bình luận
                </Text>
                </Pressable>
                {selected === ann.id && <View className="bg-white p-4 rounded-[20px] gap-3">
                  <Comments id={ann.id} archived={cls.archived} />
                </View>}
              </View>
            );
          })}
          {skip > 0 && <Pressable onPress={() => setSkip(skip - 50)}><Text className="text-primary py-3">Trang trước</Text></Pressable>}
          {classAnnouncements.length === 50 && <Pressable onPress={() => setSkip(skip + 50)}><Text className="text-primary py-3">Trang sau</Text></Pressable>}
        </View>
      </ScrollView>

      {/* Fixed Primary Action: Đăng bài */}
      {!cls.archived && <View className="bg-[#f8fafc] px-5 pt-1 pb-5">
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_CLASS.POST_ANNOUNCEMENT,
              params: { id: cls.id },
            })
          }
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">Đăng bài</Text>
        </Pressable>
      </View>}
      <LecturerClassTabs />

      {/* Class Options BottomSheet (F055 Prototype Menu) */}
      <BottomSheet
        visible={menuOpen}
        scrollable
        title="Điều hướng lớp học"
        onClose={() => setMenuOpen(false)}
      >
        <View className="gap-2">
          {[
            {
              icon: <BookOpen size={20} color={NetHocColors.primary} />,
              label: 'Bài giảng & tài liệu',
              onPress: () =>
                router.push({ pathname: ROUTES.LECTURER_LESSONS.MANAGE, params: { classId: cls.id } }),
            },
            {
              icon: <Users size={20} color={NetHocColors.primary} />,
              label: 'Thành viên lớp',
              onPress: () =>
                router.push({ pathname: ROUTES.LECTURER_CLASS.STUDENTS, params: { id: cls.id } }),
            },
            {
              icon: <Calendar size={20} color={NetHocColors.primary} />,
              label: 'Lịch sử điểm danh',
              onPress: () =>
                router.push({
                  pathname: ROUTES.LECTURER_CLASS.ATTENDANCE_HISTORY,
                  params: { id: cls.id },
                }),
            },
            {
              icon: <FileText size={20} color={NetHocColors.primary} />,
              label: 'Duyệt đơn xin nghỉ',
              onPress: () => router.push({ pathname: ROUTES.LECTURER_CLASS.LEAVE_APPROVALS, params: { classId: cls.id } }),
            },
            {
              icon: <Settings size={20} color={NetHocColors.primary} />,
              label: 'Cài đặt lớp học',
              onPress: () =>
                router.push({ pathname: ROUTES.LECTURER_CLASS.SETTINGS, params: { id: cls.id } }),
            },
          ].filter((item) => !cls.archived || item.label !== 'Cài đặt lớp học').map((item) => (
            <Pressable
              key={item.label}
              onPress={() => {
                setMenuOpen(false);
                item.onPress();
              }}
              className="flex-row items-center gap-3 p-3.5 rounded-[12px] bg-[#f8fafc]"
            >
              {item.icon}
              <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">{item.label}</Text>
              <ChevronRight size={18} color={NetHocColors.textSecondary} />
            </Pressable>
          ))}
          {!cls.archived && <View className="items-center gap-2 py-3">
            <QRCode value={cls.code} size={120} />
            <Text className="text-[20px] font-bold text-primary">{cls.code}</Text>
            <Pressable onPress={() => void share()}><Text className="text-primary py-3">Chia sẻ mã</Text></Pressable>
          </View>}
        </View>
      </BottomSheet>
    </>
  );
}
