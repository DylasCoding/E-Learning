import { useResource } from '@/services/api/resources';
import { Result, go } from '@/components/layout/Resource';
import type { MeetingSummary } from '@/features/classes/services';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, ChevronRight, Paperclip, User } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { ClassFiles } from '@/components/ui/Attachments';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, BottomSheet, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import type { ClassSessionDetail } from '@/features/classes';
import { useToastStore } from '@/store';

const AGENDA_ITEMS = [
  '18:00 · Ôn lại nghiên cứu người dùng',
  '18:15 · Thực hành 5 bước tư duy thiết kế',
  '19:00 · Thảo luận nhóm và nhận xét',
  '19:20 · Hỏi đáp, hướng dẫn bài tập',
];

/**
 * F020 — Chi tiết buổi học khớp từng chi tiết Figma (nodes 759:18992, 759:19057, 759:19123)
 */
export default function SessionDetailScreen() {
  const demo = APP_CONFIG.useMockApi;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useResource<MeetingSummary>('/sessions/' + id, !demo && !!id);
  const meeting = data.data;
  const [demoStatus, setStatus] = useState<ClassSessionDetail['status']>('upcoming');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (demo) return;
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [demo]);
  const status = demo
    ? demoStatus
    : !meeting || Date.parse(meeting.startsAt) > now
      ? 'upcoming'
      : Date.parse(meeting.endsAt) <= now
        ? 'ended'
        : 'live';
  const detail = (when: string, opts: Intl.DateTimeFormatOptions) =>
    new Date(when).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', ...opts });
  const hours = { hour: '2-digit', minute: '2-digit' } as const;
  const sessionTime = meeting
    ? detail(meeting.startsAt, hours) + ' – ' + detail(meeting.endsAt, hours)
    : '';
  const minutes = meeting
    ? Math.round((Date.parse(meeting.endsAt) - Date.parse(meeting.startsAt)) / 60000)
    : 0;
  const [menuOpen, setMenuOpen] = useState(false);

  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const meetingUrl = meeting?.meetingUrl;
  const openAt = meeting ? Date.parse(meeting.startsAt) - 300000 : 0;
  const canJoin = !!meetingUrl && now >= openAt && status !== 'ended';
  const openMeeting = async () => {
    if (!canJoin || !meetingUrl || !/^https:\/\/meet\.google\.com\/[a-z0-9-]+$/i.test(meetingUrl))
      return;
    try {
      await Linking.openURL(meetingUrl);
    } catch {
      showToast('Không mở được liên kết Google Meet.', 'error');
    }
  };

  const statusBadge = {
    upcoming: { label: 'Sắp diễn ra', tone: 'primary' as const },
    live: { label: 'Đang diễn ra', tone: 'primary' as const },
    ended: { label: 'Đã kết thúc', tone: 'success' as const },
  }[status];

  return (
    <ScreenContainer className="bg-background">
      <ClassHeader
        title="Chi tiết buổi học"
        options={demo ? () => setMenuOpen(true) : () => void data.refetch()}
      />
      {!demo && !meeting ? (
        id ? (
          <Result query={data}>{() => null}</Result>
        ) : (
          <Text>Không tìm thấy buổi học.</Text>
        )
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 44,
            gap: 20,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Title block */}
          <View className="gap-5">
            <Badge
              label={statusBadge.label}
              tone={statusBadge.tone}
              className="py-[6px]"
              textClassName="leading-[13px]"
            />
            <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">
              {demo ? 'Tư duy thiết kế' : meeting?.title}
            </Text>
            <Text className="text-[14px] leading-5 text-ink-secondary">
              {demo ? 'Thiết kế UI/UX căn bản' : meeting?.class.name}
            </Text>
          </View>

          {/* Soft-blue 3-row info card matching Figma F020 */}
          <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center">
                <Calendar size={22} color={NetHocColors.textMuted} />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                  {demo || !meeting
                    ? 'Thứ Tư, 14/10/2026'
                    : detail(meeting.startsAt, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'numeric',
                        year: 'numeric',
                      })}
                </Text>
                <Text className="text-[12px] leading-[17px] text-ink-secondary">
                  {demo ? '18:00 – 19:30 · 90 phút' : sessionTime + ' · ' + minutes + ' phút'}
                </Text>
              </View>
              <ChevronRight size={16} color={NetHocColors.primary} />
            </View>

            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center">
                <User size={22} color={NetHocColors.textMuted} />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                  {demo ? 'GV Lý Quỳnh Trân' : 'GV ' + meeting?.class.lecturer.fullName}
                </Text>
                <Text className="text-[12px] leading-[17px] text-ink-secondary">
                  {demo
                    ? 'Giảng viên UI/UX'
                    : ['Giảng viên', meeting?.class.lecturer.department].filter(Boolean).join(' ')}
                </Text>
              </View>
              <ChevronRight size={16} color={NetHocColors.primary} />
            </View>

            {demo || meetingUrl ? (
              <Pressable
                disabled={!demo && !canJoin}
                onPress={
                  demo
                    ? () => showPreset('copy', 'Đã sao chép liên kết meet.google.com/net-hoc')
                    : openMeeting
                }
                className="flex-row items-center gap-3 active:opacity-80"
              >
                <View className="h-10 w-10 items-center justify-center">
                  <Image
                    source={require('@/assets/figma/icon-video-gray.svg')}
                    style={{ width: 22, height: 22 }}
                    contentFit="contain"
                  />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                    Google Meet
                  </Text>
                  <Text className="text-[12px] leading-[17px] text-ink-secondary">
                    {demo ? 'meet.google.com/net-hoc' : meetingUrl?.slice(8)}
                  </Text>
                </View>
                <ChevronRight size={16} color={NetHocColors.primary} />
              </Pressable>
            ) : meeting?.class.room ? (
              <Text className="text-[14px] text-ink-primary">{meeting.class.room}</Text>
            ) : null}
          </View>

          {demo ? (
            <>
              {/* Section: Nội dung buổi học */}
              <View className="gap-3">
                <Text className="text-[18px] font-bold text-ink-primary">Nội dung buổi học</Text>
                <View className="gap-3.5 rounded-[20px] bg-surface p-5">
                  <Text className="text-[14px] font-bold text-ink-primary">
                    Từ thấu cảm đến ý tưởng
                  </Text>
                  {AGENDA_ITEMS.map((line) => (
                    <Text key={line} className="text-[14px] leading-[20px] text-ink-primary">
                      {line}
                    </Text>
                  ))}
                </View>
              </View>

              {/* Section: Tài liệu chuẩn bị */}
              <View className="gap-3">
                <Text className="text-[18px] font-bold text-ink-primary">Tài liệu chuẩn bị</Text>
                <View className="gap-3 rounded-[20px] bg-surface p-4">
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: ROUTES.STUDENT_LESSONS.PDF, params: { id: 'les-4' } })
                    }
                    className="flex-row items-center gap-3.5 py-1 active:opacity-80"
                  >
                    <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                      <Paperclip size={18} color={NetHocColors.textMuted} />
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                        Tu_duy_thiet_ke.pdf
                      </Text>
                      <Text className="text-[12px] text-ink-secondary">
                        12 trang · 2,4 MB · Đọc trang 1–6
                      </Text>
                    </View>
                    <ChevronRight size={16} color={NetHocColors.primary} />
                  </Pressable>

                  <View className="h-px bg-border" />

                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_LESSONS.VIDEO,
                        params: { id: 'les-2' },
                      })
                    }
                    className="flex-row items-center gap-3.5 py-1 active:opacity-80"
                  >
                    <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                      <Image
                        source={require('@/assets/figma/icon-video-gray.svg')}
                        style={{ width: 20, height: 20 }}
                        contentFit="contain"
                      />
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                        Bài 07 · Tư duy thiết kế
                      </Text>
                      <Text className="text-[12px] font-medium text-primary">
                        Video · 12 phút · Xem bài học →
                      </Text>
                    </View>
                    <ChevronRight size={16} color={NetHocColors.primary} />
                  </Pressable>
                </View>
              </View>

              {/* Bottom CTA block matching each of the 3 Figma F020 frames */}
              {status === 'upcoming' ? (
                <View className="gap-3 pt-1">
                  <Text className="text-center text-[12px] leading-[17px] text-ink-secondary">
                    Phòng học mở lúc 17:55, trước giờ học 5 phút.
                  </Text>
                  <Pressable
                    onPress={() =>
                      showToast(
                        'Phòng học sẽ mở lúc 17:55 (nhấn ⋮ góc phải để đổi trạng thái demo)',
                        'info',
                      )
                    }
                    className="h-[52px] w-full items-center justify-center rounded-[12px] bg-[#afafaf]"
                  >
                    <Text className="text-[14px] font-semibold text-ink-secondary">
                      Vào lớp online · Chưa mở
                    </Text>
                  </Pressable>
                </View>
              ) : status === 'live' ? (
                <View className="gap-3 pt-1">
                  <Text className="text-center text-[13px] font-semibold text-primary">
                    24 sinh viên đang trong lớp
                  </Text>
                  <Button
                    label="Vào lớp online"
                    onPress={() =>
                      showToast('Đang mở Google Meet · meet.google.com/net-hoc', 'success')
                    }
                  />
                </View>
              ) : (
                <View className="gap-3 rounded-[20px] bg-surface p-5">
                  <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                    Buổi học đã kết thúc lúc 19:30
                  </Text>
                  <Text className="text-[13px] leading-[20px] text-ink-secondary">
                    Xem lại bài giảng và hoàn thành bài tập trước 23:59 ngày 14/10.
                  </Text>
                  <Button
                    label="Xem lại bài học →"
                    onPress={() =>
                      router.push({
                        pathname: ROUTES.STUDENT_LESSONS.VIDEO,
                        params: { id: 'les-2' },
                      })
                    }
                  />
                </View>
              )}
            </>
          ) : (
            meeting && (
              <>
                <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
                  Nội dung buổi học
                </Text>
                <View className="gap-3 rounded-[20px] bg-surface p-4">
                  {meeting.agenda ? (
                    meeting.agenda.split(/\r?\n/).map((line, index) => (
                      <Text
                        key={index}
                        className={
                          index === 0
                            ? 'text-[14px] font-semibold leading-5 text-ink-primary'
                            : 'text-[14px] leading-5 text-ink-primary'
                        }
                      >
                        {line}
                      </Text>
                    ))
                  ) : (
                    <Text className="text-[14px] leading-5 text-ink-secondary">
                      Giảng viên chưa cập nhật nội dung.
                    </Text>
                  )}
                </View>
                <ClassFiles kind="meeting" id={meeting.id} />
                {meetingUrl && status !== 'ended' && (
                  <>
                    {!canJoin && (
                      <Text className="text-center text-[12px] text-ink-secondary">
                        Phòng học mở lúc {detail(new Date(openAt).toISOString(), hours)}, trước giờ
                        học 5 phút.
                      </Text>
                    )}
                    <Button
                      label={canJoin ? 'Vào lớp online' : 'Vào lớp online · Chưa mở'}
                      disabled={!canJoin}
                      onPress={openMeeting}
                    />
                  </>
                )}
                {status === 'ended' && (
                  <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                    Buổi học đã kết thúc lúc {detail(meeting.endsAt, hours)}
                  </Text>
                )}
                <Button
                  variant={meetingUrl && status !== 'ended' ? 'ghost' : 'primary'}
                  label={status === 'ended' ? 'Xem lại bài học →' : 'Bài học của lớp'}
                  onPress={() =>
                    go(ROUTES.STUDENT_LESSONS.LIST, undefined, { classId: meeting.classId })
                  }
                />
              </>
            )
          )}
        </ScrollView>
      )}

      {/* State switcher hidden cleanly inside ⋮ menu */}
      <BottomSheet
        visible={menuOpen}
        title="Trạng thái buổi học (Demo F020)"
        subtitle="Chuyển nhanh để xem 3 khung trạng thái trên Figma."
        onClose={() => setMenuOpen(false)}
      >
        <View className="gap-2.5">
          <Button
            label="Sắp diễn ra · 09:41"
            variant={status === 'upcoming' ? 'primary' : 'secondary'}
            size="md"
            onPress={() => {
              setStatus('upcoming');
              setMenuOpen(false);
            }}
          />
          <Button
            label="Đang diễn ra · 18:10"
            variant={status === 'live' ? 'primary' : 'secondary'}
            size="md"
            onPress={() => {
              setStatus('live');
              setMenuOpen(false);
            }}
          />
          <Button
            label="Đã kết thúc · 19:35"
            variant={status === 'ended' ? 'primary' : 'secondary'}
            size="md"
            onPress={() => {
              setStatus('ended');
              setMenuOpen(false);
            }}
          />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
