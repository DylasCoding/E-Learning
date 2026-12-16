import { Result } from '@/components/layout/Resource';
import { errorMessage, keys, queryClient } from '@/services/api/query';
import { useResource, useWrite } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { router, useLocalSearchParams } from 'expo-router';
import { Book } from 'lucide-react-native';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { useClass } from '@/features/classes/services';
import { ROUTES } from '@/constants/routes';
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
import { Badge, Button, SkeletonCard } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

/**
 * F028 — Ghi chú cá nhân (Mặc định theo mốc thời gian · Rỗng · Đang sửa tại 01:40)
 */
export default function LessonNotesScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <Notes key={id} lessonId={id ?? (APP_CONFIG.useMockApi ? 'les-2' : '')} />;
}

function Notes({ lessonId }: { lessonId: string }) {
  const demo = APP_CONFIG.useMockApi;
  const notes = useMockDbStore((s) => s.notes);
  const addOrUpdateNote = useMockDbStore((s) => s.addOrUpdateNote);
  const deleteNote = useMockDbStore((s) => s.deleteNote);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [content, setContent] = useState('');
  const path = '/lessons/' + lessonId;
  const lesson = useResource<{
    title: string;
    order: number;
    kind: string;
    chapter: { classId: string };
    progress: { seconds: number }[];
    notes: {
      id: string;
      content: string;
      seconds: number;
      updatedAt: string;
    }[];
  }>(path, !demo && !!lessonId);
  const course = useClass(lesson.data?.chapter.classId ?? '');
  const video = demo || lesson.data?.kind === 'video';
  const { at } = useLocalSearchParams<{ at?: string }>();
  const current = demo
    ? 100
    : video && at && /^\d{1,5}$/.test(at) && Number(at) <= 86400
      ? Number(at)
      : (lesson.data?.progress[0]?.seconds ?? 0);
  const heading = lesson.data
    ? String(lesson.data.order).padStart(2, '0') + '. ' + lesson.data.title
    : '';
  const stamp = (seconds: number) =>
    [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
  const timestamp = stamp(seconds);
  const lessonNotes = demo
    ? notes.filter((n) => n.lessonId === lessonId)
    : (lesson.data?.notes ?? []).map((n) => ({
        ...n,
        timestampLabel: stamp(n.seconds),
        updatedAt: new Date(n.updatedAt).toLocaleDateString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
        }),
      }));
  const finishSave = () => {
    setEditorOpen(false);
    setEditingId(null);
    setContent('');
    showToast('Đã lưu ghi chú bài học', 'success');
  };
  const save = useWrite(
    editingId ? '/notes/' + editingId : path + '/notes',
    finishSave,
    editingId ? 'patch' : 'post',
  );
  const account = useAuthStore((s) => s.user?.id);
  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete('/notes/' + id),
    onSuccess: () => {
      if (!account || useAuthStore.getState().user?.id !== account) return;
      void queryClient.invalidateQueries({
        queryKey: [...keys.account(account), path],
      });
      showToast('Đã xóa ghi chú', 'info');
    },
  });
  const startNew = () => {
    save.reset();
    setEditingId(null);
    setSeconds(current);
    setContent('');
    setEditorOpen(true);
  };
  const startEdit = (noteId: string, noteTime: string, noteContent: string) => {
    save.reset();
    setEditingId(noteId);
    const [m, s] = noteTime.split(':').map(Number);
    setSeconds((m || 0) * 60 + (s || 0));
    setContent(noteContent);
    setEditorOpen(true);
  };
  const handleSave = () => {
    if (!content.trim()) {
      showPreset('required', 'Vui lòng nhập nội dung ghi chú');
      return;
    }
    if (demo) {
      addOrUpdateNote(lessonId, timestamp, content.trim(), editingId ?? undefined);
      finishSave();
    } else {
      save.mutate({ seconds, content });
    }
  };

  const closeEditor = () => {
    if (save.isPending) return;
    save.reset();
    setEditorOpen(false);
    setEditingId(null);
  };
  const jump = (time: string) => {
    const [m, s] = time.split(':').map(Number);
    router.dismissTo({
      pathname: ROUTES.STUDENT_LESSONS.VIDEO,
      params: { id: lessonId, at: String(m * 60 + s) },
    });
  };

  if (editorOpen)
    return (
      <ScreenContainer bottomSafeArea>
        <ClassHeader title={editingId ? 'Sửa ghi chú' : 'Thêm ghi chú'} back={closeEditor} />
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 16,
              gap: 20,
              paddingBottom: 20,
            }}
          >
            <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">
              Một ý tưởng rõ hơn.
            </Text>
            <Text className="text-[14px] leading-5 text-ink-secondary">{heading}</Text>
            <Badge label={(video ? 'Mốc video · ' : '') + timestamp} tone="primary" />
            <View className="gap-[6px]">
              <Text className="text-[13px] font-semibold leading-[18px] text-ink-primary">
                Nội dung ghi chú
              </Text>
              <TextInput
                multiline
                textAlignVertical="top"
                value={content}
                onChangeText={setContent}
                editable={!save.isPending}
                maxLength={1000}
                placeholder="Ghi lại ý chính hoặc câu hỏi cần xem lại..."
                placeholderTextColor={NetHocColors.textMuted}
                className="min-h-[232px] rounded-xl border-2 border-primary bg-surface p-[14px] text-[14px] leading-5 text-ink-primary"
              />
              <Text className="text-[12px] leading-[17px] text-ink-secondary">
                {content.length} / 1.000 ký tự
              </Text>
            </View>
            <View className="rounded-[20px] bg-primary-soft p-4">
              <Text className="text-[14px] leading-5 text-ink-secondary">
                Thay đổi chỉ được lưu khi bạn chọn “{editingId ? 'Lưu thay đổi' : 'Lưu ghi chú'}”.
              </Text>
            </View>
            {save.error && (
              <Text accessibilityRole="alert" className="text-danger">
                {errorMessage(save.error)}
              </Text>
            )}
          </ScrollView>
          <View
            className="gap-3 px-5 pt-4"
            style={{ paddingBottom: Platform.OS === 'web' ? 48 : 16 }}
          >
            <Button
              label={editingId ? 'Lưu thay đổi' : 'Lưu ghi chú'}
              loading={save.isPending}
              onPress={handleSave}
            />
            <Button
              label="Hủy chỉnh sửa"
              disabled={save.isPending}
              variant="outline"
              onPress={closeEditor}
            />
          </View>
        </KeyboardAvoidingView>
      </ScreenContainer>
    );

  return (
    <ScreenContainer bottomSafeArea>
      <ClassHeader title="Ghi chú cá nhân" options={demo || lesson.data ? startNew : undefined} />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          gap: 20,
          paddingBottom: 44,
        }}
      >
        {!lessonId ? (
          <Text>Không tìm thấy bài học.</Text>
        ) : !demo && lesson.error ? (
          <Result query={lesson}>{() => null}</Result>
        ) : !demo && lesson.isLoading ? (
          <SkeletonCard />
        ) : (
          <>
            <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">
              {lessonNotes.length ? 'Ý tưởng của riêng bạn.' : 'Ghi lại để nhớ lâu hơn.'}
            </Text>
            <Text className="text-[14px] leading-5 text-ink-secondary">
              {lessonNotes.length
                ? [heading, course.data?.name].filter(Boolean).join(' · ')
                : heading}
            </Text>
            {!!lessonNotes.length && (
              <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
                <Text className="text-[12px] font-semibold leading-[17px] text-ink-primary">
                  CHỈ BẠN XEM ĐƯỢC
                </Text>
                <Text className="text-[14px] leading-5 text-ink-secondary">
                  Ghi chú được lưu theo {video ? 'video' : 'bài học'}, không chia sẻ với lớp hoặc
                  giảng viên.
                </Text>
              </View>
            )}
            {remove.error && (
              <Text accessibilityRole="alert" className="text-danger">
                {errorMessage(remove.error)}
              </Text>
            )}
            {!lessonNotes.length ? (
              <View className="min-h-[377px] pt-4 justify-center">
                <View className="items-center gap-3.5 rounded-[20px] bg-white p-6">
                  <View className="w-11 h-11 rounded-[12px] bg-primary-soft items-center justify-center">
                    <Book size={24} color={NetHocColors.primary} />
                  </View>
                  <Text className="text-[18px] leading-[22px] font-semibold text-ink-primary">
                    Bạn chưa có ghi chú
                  </Text>
                  <Text className="font-sans text-center text-[14px] leading-5 text-ink-secondary">
                    {video
                      ? 'Dừng video ở phần quan trọng rồi thêm ghi chú. Mốc thời gian giúp bạn tìm lại đoạn đó nhanh hơn.'
                      : 'Thêm ghi chú để dễ ôn tập lại trước kỳ thi.'}
                  </Text>
                  <Button
                    label={video ? '+ Ghi chú tại ' + stamp(current) : 'Tạo ghi chú đầu tiên'}
                    size="lg"
                    onPress={startNew}
                  />
                </View>
              </View>
            ) : (
              <>
                <Button
                  label={video ? '+ Ghi chú tại ' + stamp(current) : '+ Thêm ghi chú'}
                  onPress={startNew}
                />
                {lessonNotes.map((note) => (
                  <View key={note.id} className="gap-3 rounded-[20px] bg-surface p-4">
                    <View className="flex-row items-center justify-between">
                      <Pressable disabled={!video} onPress={() => jump(note.timestampLabel)}>
                        <Badge label={(video ? '▶ ' : '') + note.timestampLabel} tone="primary" />
                      </Pressable>
                      <View className="flex-row gap-2">
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Sửa ghi chú"
                          disabled={remove.isPending}
                          onPress={() => startEdit(note.id, note.timestampLabel, note.content)}
                          hitSlop={6}
                        >
                          <Text className="text-[12px] text-primary">Sửa</Text>
                        </Pressable>
                        <Text className="text-primary">·</Text>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Xóa ghi chú"
                          disabled={remove.isPending}
                          hitSlop={6}
                          onPress={() => {
                            if (!demo) return remove.mutate(note.id);
                            deleteNote(note.id);
                            showToast('Đã xóa ghi chú', 'info');
                          }}
                        >
                          <Text className="text-[12px] text-primary">Xóa</Text>
                        </Pressable>
                      </View>
                    </View>
                    <Text className="text-[14px] leading-5 text-ink-primary">{note.content}</Text>
                    <Text className="text-[11px] leading-4 text-ink-secondary">
                      {note.updatedAt}
                      {video && ' · Chạm mốc thời gian để tua video'}
                    </Text>
                  </View>
                ))}
              </>
            )}
            <Button
              size="lg"
              label={video ? 'Quay lại video' : 'Quay lại bài học'}
              variant="outline"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace(ROUTES.STUDENT_LESSONS.LIST)
              }
            />
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
