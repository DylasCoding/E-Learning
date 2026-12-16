import { Result } from '@/components/layout/Resource';
import { errorMessage } from '@/services/api/query';
import { useResource, useWrite } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { useLocalSearchParams } from 'expo-router';
import { FileText } from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button } from '@/components/ui';
import { ClassHeader, ClassPerson } from '@/features/classes/components/StudentBoard';
import { ClassFiles } from '@/components/ui/Attachments';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F017 — Chi tiết thông báo — Nội dung và bình luận
 */
export default function AnnouncementDetailScreen() {
  const demo = APP_CONFIG.useMockApi;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [draft, setDraft] = useState('');
  const [newest, sort] = useState(false);
  const announcements = useMockDbStore((s) => s.announcements);
  const addComment = useMockDbStore((s) => s.addComment);
  const user = useAuthStore((s) => s.user);
  const showPreset = useToastStore((s) => s.showPreset);
  const path = '/announcements/' + id;
  const remote = useResource<{
    id: string;
    title: string;
    content: string;
    publishAt: string;
    pinned: boolean;
    commentsDisabled: boolean;
    reminder?: string;
    class: { name: string; lecturer: { fullName: string } };
    comments: { id: string; author: { fullName: string }; createdAt: string; content: string }[];
  }>(path, !demo && !!id, 15000);
  const send = useWrite(path + '/comments', () => {
    setDraft('');
    showPreset('comment');
  });
  const stamp = (when: string) =>
    new Date(when).toLocaleDateString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }) +
    ' · ' +
    new Date(when).toLocaleTimeString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
    });
  const announcement = demo
    ? (announcements.find((a) => a.id === id) ?? announcements[0])
    : remote.data && {
        ...remote.data,
        authorName: remote.data.class.lecturer.fullName,
        createdAt: stamp(remote.data.publishAt),
        comments: remote.data.comments.map((c) => ({
          ...c,
          authorName: c.author.fullName,
          createdAt: stamp(c.createdAt),
        })),
      };
  const handleSend = () => {
    if (!draft.trim()) {
      showPreset('required', 'Vui lòng nhập nội dung bình luận');
      return;
    }
    if (!demo) {
      send.mutate({ content: draft });
      return;
    }
    if (!announcement) return;
    addComment(announcement.id, user?.fullName ?? 'Nguyễn Minh Anh', draft.trim());
    setDraft('');
    showPreset('comment');
  };

  return (
    <ScreenContainer className="bg-background">
      <ClassHeader
        title="Chi tiết thông báo"
        options={demo ? undefined : () => void remote.refetch()}
      />

      {!announcement ? (
        !id ? (
          <Text className="p-5 text-ink-secondary">Không tìm thấy thông báo.</Text>
        ) : (
          <Result query={remote}>{() => null}</Result>
        )
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingTop: 16,
              paddingHorizontal: 20,
              paddingBottom: 44,
              gap: 20,
            }}
          >
            {remote.data?.pinned && (
              <Badge
                label="Thông báo đã ghim"
                tone="primary"
                className="py-[6px]"
                textClassName="leading-[13px]"
              />
            )}
            <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">
              {announcement.title}
            </Text>
            <View className="flex-row items-center gap-3">
              <ClassPerson />
              <View className="flex-1 gap-1">
                <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                  {announcement.authorName}
                </Text>
                <Text className="text-[12px] leading-[17px] text-ink-secondary">
                  {announcement.createdAt}
                </Text>
              </View>
            </View>
            {remote.data && (
              <Text className="text-[12px] leading-[17px] text-primary">
                {remote.data.class.name}
              </Text>
            )}
            {announcement.content.split(/\n\s*\n/).map((part, index) => (
              <Text key={index} className="text-[14px] leading-[20px] text-ink-primary">
                {part}
              </Text>
            ))}
            {remote.data?.reminder && (
              <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
                <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                  Lưu ý khi vào lớp
                </Text>
                <Text className="text-[14px] leading-5 text-ink-secondary">
                  {remote.data.reminder}
                </Text>
              </View>
            )}
            {!demo && id && <ClassFiles kind="announcement" id={id} />}

            {demo && (
              <Pressable
                onPress={() => showPreset('pdf')}
                className="flex-row items-center gap-2.5 rounded-[12px] border border-border bg-background p-3"
              >
                <FileText size={18} color={NetHocColors.primary} />
                <View className="flex-1">
                  <Text className="text-[13px] font-semibold text-ink-primary">
                    Tu_duy_thiet_ke.pdf
                  </Text>
                  <Text className="text-[11px] text-ink-secondary">Nhấn để lưu về thiết bị</Text>
                </View>
              </Pressable>
            )}
            <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
              Bình luận
            </Text>
            <View className="flex-row">
              {['Cũ nhất', 'Mới nhất'].map((label, i) => (
                <Pressable
                  key={label}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: newest === !!i }}
                  onPress={() => sort(!!i)}
                  className={
                    newest === !!i
                      ? 'h-[39px] flex-1 items-center justify-center border-b-[3px] border-primary'
                      : 'h-[39px] flex-1 items-center justify-center border-b border-border'
                  }
                >
                  <Text
                    className={
                      newest === !!i
                        ? 'text-[12px] font-semibold text-primary'
                        : 'text-[12px] text-ink-secondary'
                    }
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View className="gap-3 rounded-[20px] bg-surface p-4">
              {!announcement.comments.length && (
                <Text className="text-[14px] text-ink-secondary">Chưa có bình luận.</Text>
              )}
              {(newest ? [...announcement.comments].reverse() : announcement.comments).map(
                (cmt) => (
                  <View key={cmt.id} className="gap-3">
                    <View className="flex-row items-center gap-3">
                      <ClassPerson />
                      <View className="flex-1 gap-1">
                        <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                          {cmt.authorName}
                        </Text>
                        <Text className="text-[12px] leading-[17px] text-ink-secondary">
                          {cmt.createdAt}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-[14px] leading-5 text-ink-primary">{cmt.content}</Text>
                  </View>
                ),
              )}
            </View>
            <Text className="text-[12px] leading-[17px] text-ink-secondary">
              {announcement.comments.length} bình luận
            </Text>
            {!demo && remote.data?.commentsDisabled ? <Text className="text-ink-secondary">Đã tắt bình luận</Text> : <>
            <TextInput
              value={draft}
              editable={!send.isPending}
              onChangeText={setDraft}
              placeholder="Viết bình luận cho lớp..."
              placeholderTextColor={NetHocColors.textMuted}
              className="h-12 rounded-[12px] border border-border bg-surface px-3 text-[14px] text-ink-primary"
            />
            {send.error && (
              <Text accessibilityRole="alert" className="text-danger">
                {errorMessage(send.error)}
              </Text>
            )}
            <Button label="Gửi bình luận" loading={send.isPending} onPress={handleSend} />
            </>}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </ScreenContainer>
  );
}
