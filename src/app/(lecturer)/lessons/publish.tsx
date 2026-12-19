import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, Check, CheckCircle2, Clock, Video } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { publishLesson } from '@/features/lessons/services/lessonUpload';
import { type MockLesson, useMockDbStore } from '@/mocks';
import { refreshLessons } from '@/mocks/remote';
import { useToastStore } from '@/store';

const PUBLISH_GROUPS = [
  { id: 'cls-ux01', name: 'Thiết kế giao diện UX01', shortName: 'UX01', studentCount: 42 },
  { id: 'cls-rn02', name: 'Lập trình Di động React Native', shortName: 'RN02', studentCount: 38 },
  { id: 'cls-db03', name: 'Hệ quản trị Cơ sở dữ liệu', shortName: 'DB03', studentCount: 45 },
];

const pad = (n: number) => String(n).padStart(2, '0');
const tomorrow = () => {
  const d = new Date(Date.now() + 86400000);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
/** Parses "DD/MM/YYYY" + "HH:mm" in local time; null when the text is not a valid date. */
function parseSchedule(date: string, time: string) {
  const d = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date.trim());
  const t = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!d || !t) return null;
  const at = new Date(+d[3], +d[2] - 1, +d[1], +t[1], +t[2]);
  return at.getDate() === +d[1] && +t[1] < 24 && +t[2] < 60 ? at : null;
}

/**
 * F066 (BottomSheet Đăng & hẹn giờ) & F066-S (Đã hẹn giờ / Đã đăng bài giảng thành công)
 */
export default function PublishLessonScreen() {
  const { classId, title, chapter, type, lessonId } = useLocalSearchParams<{
    classId?: string;
    title?: string;
    chapter?: string;
    type?: string;
    /** Draft lesson created by the upload screen (API mode). */
    lessonId?: string;
  }>();
  const live = !APP_CONFIG.useMockApi && Boolean(lessonId);

  const createLesson = useMockDbStore((s) => s.createLesson);
  const classes = useMockDbStore((s) => s.classes);
  // With the API the lecturer publishes to their own active classes.
  const groups = useMemo(
    () =>
      live
        ? classes
            .filter((c) => c.status === 'active')
            .map((c) => ({ id: c.id, name: c.name, shortName: c.code, studentCount: c.studentCount }))
        : PUBLISH_GROUPS,
    [live, classes]
  );
  const [publishing, setPublishing] = useState(false);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    live
      ? [classId ?? groups[0]?.id].filter((id): id is string => Boolean(id))
      : [
          PUBLISH_GROUPS.some((g) => g.id === classId) ? (classId as string) : PUBLISH_GROUPS[0].id,
          PUBLISH_GROUPS[1].id,
        ]
  );
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('schedule');
  const [scheduleDate, setScheduleDate] = useState(() => (live ? tomorrow() : '15/10/2026'));
  const [scheduleTime, setScheduleTime] = useState('07:00');
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [publishedSuccess, setPublishedSuccess] = useState(false);

  const lessonTitle = title || 'Thiết kế Component & Variants';
  const chapterTitle = chapter || 'Chương 1 · Nền tảng Design System';
  const lessonType: MockLesson['type'] =
    type === 'reading' || type === 'pdf' ? type : 'video';

  const formatSummary =
    lessonType === 'video'
      ? 'Video · 20 phút'
      : lessonType === 'pdf'
        ? 'PDF · 12 trang'
        : 'Bài đọc · 10 phút';

  const selectedGroups = useMemo(
    () => groups.filter((g) => selectedIds.includes(g.id)),
    [groups, selectedIds]
  );

  const totalStudents = useMemo(
    () => selectedGroups.reduce((sum, g) => sum + g.studentCount, 0),
    [selectedGroups]
  );

  const toggleGroup = (groupId: string) => {
    setSelectedIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const handlePublish = async () => {
    if (selectedIds.length === 0) {
      showPreset('required', 'Vui lòng chọn ít nhất 1 nhóm lớp');
      return;
    }

    if (live && lessonId) {
      let publishAt: Date | undefined;
      if (publishMode === 'schedule') {
        const at = parseSchedule(scheduleDate, scheduleTime);
        if (!at) {
          showToast('Ngày giờ không hợp lệ (DD/MM/YYYY và HH:mm)', 'error');
          return;
        }
        if (at.getTime() <= Date.now()) {
          showToast('Chọn thời gian trong tương lai', 'error');
          return;
        }
        publishAt = at;
      }
      setPublishing(true);
      try {
        await publishLesson(lessonId, { classIds: selectedIds, publishAt, notifyStudents });
        await refreshLessons(selectedIds).catch(() => undefined);
      } catch (e) {
        showToast(e instanceof Error ? e.message : 'Không đăng được bài giảng', 'error');
        return;
      } finally {
        setPublishing(false);
      }
      showToast(
        publishAt
          ? `Đã hẹn giờ đăng cho ${selectedIds.length} nhóm lớp`
          : `Đã đăng bài giảng tới ${selectedIds.length} nhóm lớp`,
        'success'
      );
      setPublishedSuccess(true);
      return;
    }

    const scheduledLabel =
      publishMode === 'schedule' ? `Mở lúc ${scheduleTime} · ${scheduleDate}` : undefined;

    for (const targetClassId of selectedIds) {
      createLesson({
        classId: targetClassId,
        chapterTitle,
        title: lessonTitle,
        type: lessonType,
        scheduledLabel,
      });
    }

    showToast(
      publishMode === 'schedule'
        ? `Đã hẹn giờ đăng cho ${selectedIds.length} nhóm lớp`
        : `Đã đăng bài giảng tới ${selectedIds.length} nhóm lớp`,
      'success'
    );
    setPublishedSuccess(true);
  };

  // F066-S: Success state matching Figma frame
  if (publishedSuccess) {
    const isScheduled = publishMode === 'schedule';
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
        {/* Header */}
        <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
          <Pressable
            onPress={() => router.replace(ROUTES.LECTURER_LESSONS.MANAGE)}
            className="h-[44px] w-[44px] items-start justify-center">
            <Image
              source={require('@/assets/figma/icon-back.svg')}
              style={{ width: 24, height: 24 }}
              contentFit="contain"
            />
          </Pressable>
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Tạo bài giảng</Text>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 28,
            paddingBottom: 140,
            gap: 20,
            alignItems: 'center',
          }}
          showsVerticalScrollIndicator={false}>
          {/* 72x72 soft-blue circular icon container */}
          <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-[#dbeafe]">
            {isScheduled ? (
              <Clock size={34} color={NetHocColors.primary} />
            ) : (
              <CheckCircle2 size={34} color={NetHocColors.primary} />
            )}
          </View>

          <View className="items-center gap-2 px-2">
            <Text className="text-center text-[24px] font-bold tracking-[-0.5px] text-[#0f172a]">
              {isScheduled ? 'Đã hẹn giờ đăng bài giảng' : 'Đã đăng bài giảng'}
            </Text>
            <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
              {isScheduled
                ? `Bài giảng sẽ tự động đăng lúc ${scheduleTime} ngày ${scheduleDate} cho các nhóm đã chọn.`
                : 'Bài giảng đã hiển thị cho sinh viên ở các nhóm lớp đã chọn.'}
            </Text>
          </View>

          {/* Soft-blue Summary Card */}
          <View className="w-full gap-3 rounded-[20px] bg-[#dbeafe] p-4">
            <View className="self-start rounded-full bg-white px-2.5 py-1">
              <Text className="text-[12px] font-semibold text-[#2563eb]">
                {isScheduled ? 'Đã hẹn giờ' : 'Đã đăng'}
              </Text>
            </View>

            <View className="gap-1">
              <Text className="text-[17px] font-bold text-[#0f172a]">{lessonTitle}</Text>
              <Text className="text-[12px] text-[#475569]">
                {chapterTitle} · ThS. Trần Quốc Bảo
              </Text>
            </View>

            <View className="h-[1px] bg-[#bfdbfe]" />

            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#475569]">Nội dung</Text>
                <Text className="text-[13px] font-semibold text-[#0f172a]">{formatSummary}</Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#475569]">Lớp nhận bài</Text>
                <Text className="text-[13px] font-semibold text-[#0f172a]">
                  {selectedGroups.map((g) => g.shortName).join(', ')}
                </Text>
              </View>
              {isScheduled ? (
                <View className="flex-row items-center justify-between">
                  <Text className="text-[13px] text-[#475569]">Thời gian đăng</Text>
                  <Text className="text-[13px] font-semibold text-[#2563eb]">
                    {scheduleTime} · {scheduleDate}
                  </Text>
                </View>
              ) : null}
            </View>

            <Text className="pt-1 text-[12px] leading-[18px] text-[#475569]">
              {notifyStudents
                ? `Sinh viên (${totalStudents} người) sẽ nhận thông báo khi bài giảng được đăng.`
                : 'Không gửi thông báo tự động khi bài giảng được đăng.'}
            </Text>
          </View>
        </ScrollView>

        {/* Bottom 2 Fixed Buttons matching Figma F066-S */}
        <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                params: {
                  title: lessonTitle,
                  chapter: chapterTitle,
                  type: lessonType,
                  courseName: selectedGroups[0]?.name ?? 'Thiết kế giao diện UX01',
                },
              })
            }
            className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Xem bài giảng</Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace(ROUTES.LECTURER_LESSONS.MANAGE)}
            className="h-[52px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
            <Text className="text-[14px] font-semibold text-[#2563eb]">Về quản lý bài giảng</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // F066: Dimmed Tạo bài giảng backdrop + BottomSheet Đăng & hẹn giờ
  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Background faint preview of F064 Tạo bài giảng */}
      <View className="flex-1">
        <View className="h-[56px] flex-row items-center gap-3 px-5 opacity-40">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 24, height: 24 }}
            contentFit="contain"
          />
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Tạo bài giảng</Text>
        </View>

        <View className="gap-3 px-5 pt-2 opacity-40">
          <Text className="text-[12px] text-[#475569]">
            Thiết kế giao diện UX01 · Chương 1 · ThS. Trần Quốc Bảo
          </Text>
          <View className="flex-row items-center gap-3 rounded-[12px] bg-[#dbeafe] p-3">
            <Video size={22} color="#64748b" />
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-[#0f172a]">
                Dinh_nghia_dao_ham.mp4
              </Text>
              <Text className="text-[12px] text-[#475569]">20 phút · 142 MB · Đã tải lên</Text>
            </View>
          </View>
        </View>

        {/* Dimmed overlay + anchored BottomSheet */}
        <View className="absolute inset-0 justify-end bg-[#0f172a66]">
          <Pressable className="flex-1" onPress={() => router.back()} />

          <View className="max-h-[86%] rounded-t-[32px] bg-white px-5 pb-6 pt-3">
            {/* Sheet handle */}
            <View className="mb-3 h-[4px] w-[40px] self-center rounded-full bg-[#e2e8f0]" />

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 16, paddingBottom: 8 }}>
              {/* Sheet Title */}
              <View className="gap-1">
                <Text className="text-[24px] font-bold tracking-[-0.5px] text-[#0f172a]">
                  Đăng & hẹn giờ
                </Text>
                <Text className="text-[13px] text-[#475569]">
                  {lessonTitle} · {formatSummary.replace(' · ', ' ')}
                </Text>
              </View>

              {/* Multi-group Checkboxes */}
              <View className="gap-2.5">
                <Text className="text-[13px] font-semibold text-[#0f172a]">
                  Chọn nhóm đăng · Đã chọn {selectedIds.length} nhóm
                </Text>

                {groups.map((group) => {
                  const checked = selectedIds.includes(group.id);
                  return (
                    <Pressable
                      key={group.id}
                      onPress={() => toggleGroup(group.id)}
                      className={`flex-row items-center gap-3 rounded-[14px] border p-3.5 ${
                        checked
                          ? 'border-[#2563eb] bg-[#dbeafe]'
                          : 'border-[#e2e8f0] bg-white'
                      }`}>
                      <View
                        className={`h-[20px] w-[20px] items-center justify-center rounded-[6px] border ${
                          checked
                            ? 'border-[#2563eb] bg-[#2563eb]'
                            : 'border-[#cbd5e1] bg-white'
                        }`}>
                        {checked ? <Check size={14} color="#ffffff" /> : null}
                      </View>
                      <View className="flex-1">
                        <Text className="text-[14px] font-semibold text-[#0f172a]">
                          {group.name}
                        </Text>
                        <Text className="text-[12px] text-[#475569]">
                          {group.studentCount} sinh viên
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* Timing Radio Row */}
              <View className="gap-2.5">
                <Text className="text-[13px] font-semibold text-[#0f172a]">Thời điểm đăng</Text>
                <View className="flex-row gap-2.5">
                  {(
                    [
                      { key: 'now', label: 'Đăng ngay' },
                      { key: 'schedule', label: 'Hẹn giờ' },
                    ] as const
                  ).map((opt) => {
                    const active = publishMode === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        onPress={() => setPublishMode(opt.key)}
                        className={`h-[44px] flex-1 flex-row items-center gap-2.5 rounded-[12px] border px-3.5 ${
                          active
                            ? 'border-[#2563eb] bg-[#dbeafe]'
                            : 'border-[#e2e8f0] bg-white'
                        }`}>
                        <View
                          className={`h-[18px] w-[18px] items-center justify-center rounded-full border ${
                            active ? 'border-[#2563eb]' : 'border-[#cbd5e1]'
                          }`}>
                          {active ? (
                            <View className="h-[10px] w-[10px] rounded-full bg-[#2563eb]" />
                          ) : null}
                        </View>
                        <Text
                          className={`text-[14px] font-semibold ${
                            active ? 'text-[#2563eb]' : 'text-[#0f172a]'
                          }`}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {publishMode === 'schedule' ? (
                  <View className="flex-row gap-2.5 pt-1">
                    <View className="flex-1 gap-1">
                      <Text className="text-[12px] text-[#475569]">Ngày đăng</Text>
                      <View className="h-[44px] flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3">
                        <Calendar size={16} color="#64748b" />
                        <TextInput
                          value={scheduleDate}
                          onChangeText={setScheduleDate}
                          placeholder="DD/MM/YYYY"
                          className="flex-1 text-[14px] text-[#0f172a]"
                        />
                      </View>
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="text-[12px] text-[#475569]">Giờ đăng</Text>
                      <View className="h-[44px] flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3">
                        <Clock size={16} color="#64748b" />
                        <TextInput
                          value={scheduleTime}
                          onChangeText={setScheduleTime}
                          placeholder="HH:mm"
                          className="flex-1 text-[14px] text-[#0f172a]"
                        />
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>

              {/* Left-Switch Notification Toggle */}
              <View className="gap-1.5">
                <View className="flex-row items-center gap-3">
                  <Switch
                    value={notifyStudents}
                    onValueChange={setNotifyStudents}
                    trackColor={{ false: '#cbd5e1', true: '#2563eb' }}
                    thumbColor="#ffffff"
                  />
                  <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
                    Gửi thông báo cho sinh viên
                  </Text>
                </View>
                <Text className="text-[12px] text-[#475569]">
                  Thông báo tới {totalStudents} sinh viên khi bài được đăng.
                </Text>
              </View>

              {/* Primary Pill CTA */}
              <Pressable
                onPress={handlePublish}
                disabled={publishing}
                className="mt-1 h-[48px] flex-row items-center justify-center gap-2 rounded-full bg-[#2563eb]">
                {publishing ? <ActivityIndicator color="#ffffff" /> : null}
                <Text className="text-[14px] font-semibold text-white">
                  {publishMode === 'schedule'
                    ? `Hẹn giờ đăng cho ${selectedIds.length} nhóm`
                    : `Đăng ngay cho ${selectedIds.length} nhóm`}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
