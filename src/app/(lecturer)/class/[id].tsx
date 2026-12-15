import { ClassSpace } from '@/features/classes';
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
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';

const CLASS_COVER = require('../../../../assets/figma/lecturer-class-cover.png');
const BACK_ICON = require('../../../../assets/figma/icon-back.svg');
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
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <ClassSpace />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);

  const [menuOpen, setMenuOpen] = useState(false);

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

  const handleTabPress = (tab: ClassTab) => {
    if (tab === 'feed') return;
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
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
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
            <Image
              source={CLASS_COVER}
              style={{ width: '100%', height: '100%', position: 'absolute' }}
              contentFit="cover"
            />
            <View className="bg-[#dbeafe] w-[184px] h-full pl-5 pr-3 py-6 justify-between rounded-r-[20px]">
              <View className="self-start bg-[#7dd3fc] px-3 py-1.5 rounded-full">
                <Text className="text-[12px] font-bold text-[#0f172a]">
                  {cls.studentCount} sinh viên
                </Text>
              </View>
              <Text
                className="text-[22px] font-bold text-[#0f172a] leading-[28px]"
                numberOfLines={3}
              >
                {cls.code} – {cls.name}
              </Text>
            </View>
          </View>

          {/* 3 Quick Actions */}
          <View className="flex-row gap-2.5">
            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.LECTURER_CLASS.ATTENDANCE, params: { id: cls.id } })
              }
              className="flex-1 h-[48px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#2563eb]">Điểm danh</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                router.push({ pathname: ROUTES.LECTURER_REPORTS.OVERVIEW, params: { id: cls.id } })
              }
              className="flex-1 h-[48px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#2563eb]">Báo cáo</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push(ROUTES.SHARED.QA_LIST)}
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
                onPress={() => handleTabPress(t.key)}
                className="flex-1 h-[50px] items-center justify-center relative"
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
        <View className="px-5 pt-[18px] pb-6 gap-4">
          {classAnnouncements.map((ann, idx) => {
            const isPinned = Boolean(ann.pinned);
            const seenCount = Math.max(1, cls.studentCount - (idx === 0 ? 2 : 8));
            return (
              <View key={ann.id} className="gap-2">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[12px] text-[#475569]">
                    {ann.authorName} · {ann.createdAt}
                  </Text>
                  {isPinned && (
                    <Text className="text-[12px] font-bold text-[#2563eb]">Đã ghim</Text>
                  )}
                </View>

                <View
                  className={`rounded-[20px] p-5 flex-row items-center gap-3 ${
                    isPinned ? 'bg-[#dbeafe]' : 'bg-white'
                  }`}
                >
                  <View className="flex-1 gap-1.5">
                    <Text className="text-[17px] font-semibold text-[#0f172a] leading-[22px]">
                      {ann.title}
                    </Text>
                    <Text className="text-[14px] text-[#475569] leading-[20px]">
                      {ann.content}
                    </Text>
                  </View>

                  {isPinned && (
                    <View className="w-[82px] h-[82px] rounded-full bg-[#eef2ff] items-center justify-center border-2 border-white">
                      <Users size={36} color={NetHocColors.primary} />
                    </View>
                  )}
                </View>

                <Text className="text-[12px] text-[#475569]">
                  Đã xem {seenCount}/{cls.studentCount} · {ann.comments.length} bình luận
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Fixed Primary Action: Đăng bài */}
      <View className="bg-[#f8fafc] px-5 pt-2 pb-5">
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
      </View>

      {/* Class Options BottomSheet (F055 Prototype Menu) */}
      <BottomSheet
        visible={menuOpen}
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
              onPress: () => router.push(ROUTES.LECTURER_CLASS.LEAVE_APPROVALS),
            },
            {
              icon: <Settings size={20} color={NetHocColors.primary} />,
              label: 'Cài đặt lớp học',
              onPress: () =>
                router.push({ pathname: ROUTES.LECTURER_CLASS.SETTINGS, params: { id: cls.id } }),
            },
          ].map((item) => (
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
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
