import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  BookOpen,
  ClipboardList,
  Copy,
  FolderOpen,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Pin,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import {
  AppHeader,
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
} from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { MOCK_CLASS_MEMBERS } from '@/features/classes';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type ClassTab = 'feed' | 'lessons' | 'assignments' | 'members';

/**
 * F016 (Bảng tin lớp) · F018 (Thành viên lớp) · F022 (Modal rời lớp)
 */
export default function StudentClassDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [activeTab, setActiveTab] = useState<ClassTab>('feed');
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const classes = useMockDbStore((s) => s.classes);
  const announcements = useMockDbStore((s) => s.announcements);
  const lessons = useMockDbStore((s) => s.lessons);
  const assignments = useMockDbStore((s) => s.assignments);
  const leaveClass = useMockDbStore((s) => s.leaveClass);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const cls = classes.find((c) => c.id === id) ?? classes[0];
  const classAnnouncements = announcements.filter((a) => a.classId === cls.id);
  const classLessons = lessons.filter((l) => l.classId === cls.id);
  const classAssignments = assignments.filter((a) => a.classId === cls.id);

  const handleLeaveClass = () => {
    leaveClass(cls.id);
    setLeaveConfirmOpen(false);
    showToast(`Đã rời khỏi lớp ${cls.name}`, 'info');
    router.replace(ROUTES.STUDENT_TABS.CLASSES);
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Bảng tin lớp"
        className="border-b-0 bg-background"
        rightSlot={
          <Pressable
            onPress={() => setMenuOpen(true)}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-[10px]">
            <MoreHorizontal size={20} color={NetHocColors.textSecondary} />
          </Pressable>
        }
      />

      <View className="gap-2.5 bg-background px-5 pb-3 pt-1">
        <Image
          source={require('@/assets/figma/class-cover-1.png')}
          style={{ width: '100%', height: 128, borderRadius: 16 }}
          contentFit="cover"
        />
        <View className="gap-0.5">
          <Text className="text-[22px] font-bold text-ink-primary">{cls.name}</Text>
          <Text className="text-[13px] text-ink-secondary">
            {cls.lecturerName} · {cls.studentCount} sinh viên
          </Text>
        </View>
      </View>

      {/* Segmented Tabs matching F016 */}
      <View className="flex-row border-b border-border bg-background px-5">
        {(
          [
            { key: 'feed', label: 'Bảng tin' },
            { key: 'lessons', label: 'Bài học' },
            { key: 'assignments', label: 'Bài tập' },
            { key: 'members', label: 'Thành viên' },
          ] as const
        ).map((item) => {
          const active = activeTab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setActiveTab(item.key)}
              className={cn(
                'flex-1 items-center border-b-2 py-3',
                active ? 'border-primary' : 'border-transparent'
              )}>
              <Text
                className={cn(
                  'text-[13px] font-semibold',
                  active ? 'text-primary' : 'text-ink-secondary'
                )}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
        showsVerticalScrollIndicator={false}>
        {activeTab === 'feed' ? (
          <>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: ROUTES.STUDENT_CLASS.MATERIALS,
                  params: { id: cls.id },
                })
              }
              className="flex-row items-center justify-between rounded-[14px] border border-primary/25 bg-primary-soft/50 px-4 py-3">
              <View className="flex-row items-center gap-2.5">
                <FolderOpen size={18} color={NetHocColors.primary} />
                <Text className="text-[14px] font-semibold text-primary">Tài liệu lớp học</Text>
              </View>
              <Text className="text-[13px] font-semibold text-primary">Xem →</Text>
            </Pressable>

            {classAnnouncements.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<MessageSquare size={26} color={NetHocColors.primary} />}
                  title="Chưa có bài đăng nào"
                  description="Thông báo và tài liệu từ giảng viên sẽ hiển thị tại bảng tin lớp."
                />
              </Card>
            ) : (
              classAnnouncements.map((ann) => (
                <Card
                  key={ann.id}
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.STUDENT_CLASS.ANNOUNCEMENT,
                      params: { id: ann.id },
                    })
                  }
                  className="gap-3">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2.5">
                      <Avatar name={ann.authorName} size="sm" />
                      <View>
                        <Text className="text-[14px] font-semibold text-ink-primary">
                          {ann.authorName}
                        </Text>
                        <Text className="text-[11px] text-ink-secondary">{ann.createdAt}</Text>
                      </View>
                    </View>
                    {ann.pinned ? (
                      <View className="flex-row items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1">
                        <Pin size={12} color={NetHocColors.primary} />
                        <Text className="text-[11px] font-semibold text-primary">Đã ghim</Text>
                      </View>
                    ) : null}
                  </View>

                  <View className="gap-1.5">
                    <Text className="text-[15px] font-bold text-ink-primary">{ann.title}</Text>
                    <Text className="text-[13px] leading-[20px] text-ink-secondary">
                      {ann.content}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => showPreset('pdf')}
                    className="flex-row items-center gap-3 rounded-[12px] bg-background p-3">
                    <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-primary-soft">
                      <Paperclip size={18} color={NetHocColors.textSecondary} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[13px] font-bold text-ink-primary">
                        Tu_duy_thiet_ke.pdf
                      </Text>
                      <Text className="text-[11px] text-ink-secondary">PDF · 12 trang · 2,4 MB</Text>
                    </View>
                  </Pressable>

                  <View className="border-t border-border pt-2.5">
                    <Text className="text-[12px] font-semibold text-primary">
                      {ann.comments.length} bình luận · Xem thông báo →
                    </Text>
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}

        {activeTab === 'lessons' ? (
          classLessons.length === 0 ? (
            <Card>
              <EmptyState
                icon={<BookOpen size={26} color={NetHocColors.primary} />}
                title="Chưa có bài học"
                description="Danh sách bài học của lớp sẽ sớm được giảng viên cập nhật."
              />
            </Card>
          ) : (
            <>
              <View className="flex-row gap-2.5">
                <View className="flex-1">
                  <Button
                    label="Mở danh sách chương"
                    variant="soft"
                    size="sm"
                    onPress={() => router.push(ROUTES.STUDENT_LESSONS.LIST)}
                  />
                </View>
                <View className="flex-1">
                  <Button
                    label="Bài đã tải (Offline)"
                    variant="secondary"
                    size="sm"
                    onPress={() => router.push(ROUTES.STUDENT_LESSONS.OFFLINE)}
                  />
                </View>
              </View>
              {classLessons.map((les) => (
                <Card
                  key={les.id}
                  onPress={() => {
                    if (les.status === 'locked') {
                      showPreset('lock', `${les.title} sẽ mở lúc ${les.unlockAtLabel}`);
                    } else if (les.type === 'video') {
                      router.push({ pathname: ROUTES.STUDENT_LESSONS.VIDEO, params: { id: les.id } });
                    } else if (les.type === 'reading') {
                      router.push({ pathname: ROUTES.STUDENT_LESSONS.READING, params: { id: les.id } });
                    } else {
                      router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: les.id } });
                    }
                  }}
                  className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 gap-1">
                    <Text className="text-[11px] font-semibold text-ink-secondary">
                      {les.chapterTitle}
                    </Text>
                    <Text className="text-[14px] font-bold text-ink-primary">{les.title}</Text>
                  </View>
                  <Badge
                    label={
                      les.status === 'completed'
                        ? 'Đã học'
                        : les.status === 'locked'
                          ? 'Hẹn giờ'
                          : 'Đang mở'
                    }
                    tone={
                      les.status === 'completed'
                        ? 'success'
                        : les.status === 'locked'
                          ? 'neutral'
                          : 'primary'
                    }
                  />
                </Card>
              ))}
            </>
          )
        ) : null}

        {activeTab === 'assignments' ? (
          classAssignments.length === 0 ? (
            <Card>
              <EmptyState
                icon={<ClipboardList size={26} color={NetHocColors.primary} />}
                title="Không có bài tập"
                description="Mọi bài tập được giao trong lớp sẽ xuất hiện tại đây."
              />
            </Card>
          ) : (
            classAssignments.map((asg) => (
              <Card
                key={asg.id}
                onPress={() =>
                  router.push({
                    pathname:
                      asg.type === 'quiz'
                        ? ROUTES.STUDENT_ASSIGNMENTS.QUIZ_INTRO
                        : ROUTES.STUDENT_ASSIGNMENTS.ESSAY_DETAIL,
                    params: { id: asg.id },
                  })
                }
                className="gap-1.5">
                <Text className="text-[15px] font-bold text-ink-primary">{asg.title}</Text>
                <Text className="text-[12px] text-ink-secondary">Hạn nộp: {asg.dueDateLabel}</Text>
              </Card>
            ))
          )
        ) : null}

        {activeTab === 'members' ? (
          <View className="gap-4">
            <View className="gap-2">
              <Text className="text-[13px] font-semibold text-ink-secondary">Giảng viên (1)</Text>
              {MOCK_CLASS_MEMBERS.filter((m) => m.role === 'lecturer').map((m) => (
                <Card key={m.id} className="flex-row items-center gap-3 p-3.5">
                  <Avatar name={m.name} size="md" />
                  <View className="flex-1">
                    <Text className="text-[15px] font-semibold text-ink-primary">{m.name}</Text>
                    <Text className="text-[12px] text-ink-secondary">{m.email}</Text>
                  </View>
                  <Badge label="Giảng viên" tone="primary" />
                </Card>
              ))}
            </View>

            <View className="gap-2">
              <Text className="text-[13px] font-semibold text-ink-secondary">
                Sinh viên ({cls.studentCount})
              </Text>
              {MOCK_CLASS_MEMBERS.filter((m) => m.role === 'student').map((m) => (
                <Card key={m.id} className="flex-row items-center gap-3 p-3.5">
                  <Avatar name={m.name} size="md" />
                  <View className="flex-1">
                    <Text className="text-[14px] font-semibold text-ink-primary">{m.name}</Text>
                    <Text className="text-[12px] text-ink-secondary">
                      {m.code} · {m.email}
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Class Options Sheet */}
      <BottomSheet
        visible={menuOpen}
        title={cls.name}
        subtitle={`Mã lớp: ${cls.code}`}
        onClose={() => setMenuOpen(false)}>
        <View className="gap-2.5">
          <Button
            label={`Sao chép mã lớp ${cls.code}`}
            variant="secondary"
            size="md"
            leftIcon={<Copy size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setMenuOpen(false);
              showPreset('copy', `Đã sao chép mã lớp ${cls.code}`);
            }}
          />
          <Button
            label="Mở tài liệu lớp học"
            variant="secondary"
            size="md"
            leftIcon={<FolderOpen size={18} color={NetHocColors.primary} />}
            onPress={() => {
              setMenuOpen(false);
              router.push({
                pathname: ROUTES.STUDENT_CLASS.MATERIALS,
                params: { id: cls.id },
              });
            }}
          />
          <Button
            label="Rời khỏi lớp học"
            variant="danger"
            size="md"
            leftIcon={<LogOut size={18} color={NetHocColors.white} />}
            onPress={() => {
              setMenuOpen(false);
              setLeaveConfirmOpen(true);
            }}
          />
        </View>
      </BottomSheet>

      {/* F022 — Rời lớp (modal xác nhận) */}
      <ConfirmModal
        visible={leaveConfirmOpen}
        title="Rời khỏi lớp học?"
        description={`Bạn sẽ không còn nhận thông báo hay truy cập tài liệu mới từ lớp "${cls.name}". Bạn có thể tham gia lại bằng mã lớp sau.`}
        confirmLabel="Rời lớp"
        cancelLabel="Ở lại"
        confirmVariant="danger"
        onConfirm={handleLeaveClass}
        onCancel={() => setLeaveConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}
