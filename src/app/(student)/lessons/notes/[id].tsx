import { Result } from '@/components/layout/Resource';
import { errorMessage, keys, queryClient } from '@/services/api/query';
import { useResource, useWrite } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { useLocalSearchParams } from 'expo-router';
import { Clock, NotebookPen, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card, EmptyState, SkeletonCard } from '@/components/ui';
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
    progress: { seconds: number }[];
    notes: { id: string; content: string; seconds: number; updatedAt: string }[];
  }>(path, !demo && !!lessonId);
  const stamp = (seconds: number) =>
    [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
  const timestamp = stamp(seconds);
  const lessonNotes = demo ? notes.filter((n) => n.lessonId === lessonId) : (lesson.data?.notes ?? []).map((n) => ({
    ...n,
    timestampLabel: stamp(n.seconds),
    updatedAt: new Date(n.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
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
      void queryClient.invalidateQueries({ queryKey: [...keys.account(account), path] });
      showToast('Đã xóa ghi chú', 'info');
    },
  });
  const startNew = () => {
    save.reset();
    setEditingId(null);
    setSeconds(demo ? 100 : (lesson.data?.progress[0]?.seconds ?? 0));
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

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Ghi chú cá nhân"
        subtitle={`${lessonNotes.length} ghi chú`}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            disabled={!demo && !lesson.data}
            onPress={startNew}
            className="flex-row items-center gap-1 rounded-[10px] bg-primary px-3 py-1.5">
            <Plus size={15} color={NetHocColors.white} />
            <Text className="text-[12px] font-semibold text-white">Thêm</Text>
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 14 }}>
        {editorOpen ? (
          <Card className="gap-3 border-primary">
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] font-bold text-ink-primary">
                {editingId ? `Đang sửa ghi chú tại ${timestamp}` : `Ghi chú mới tại ${timestamp}`}
              </Text>
              <Badge label={timestamp} tone="primary" />
            </View>

            <TextInput
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={content}
              onChangeText={setContent}
              placeholder="Ghi lại ý chính hoặc câu hỏi cần xem lại..."
              placeholderTextColor={NetHocColors.textMuted}
              className="min-h-[100px] rounded-[12px] border border-border bg-background p-3 text-[14px] text-ink-primary"
            />

            <View className="flex-row gap-2.5">
              <View className="flex-1">
                <Button
                  disabled={save.isPending}
                  label="Hủy"
                  variant="secondary"
                  size="sm"
                  onPress={() => setEditorOpen(false)}
                />
              </View>
              <View className="flex-1">
                <Button label="Lưu ghi chú" size="sm" loading={save.isPending} onPress={handleSave} />
              </View>
            </View>
          </Card>
        ) : null}

        {save.error || remove.error ? (
          <Text accessibilityRole="alert" className="text-danger">{errorMessage(save.error ?? remove.error)}</Text>
        ) : null}
        {!lessonId ? <Text>Không tìm thấy bài học.</Text>
          : !demo && lesson.error ? <Result query={lesson}>{() => null}</Result>
          : !demo && lesson.isLoading ? <SkeletonCard />
          : lessonNotes.length === 0 ? (
          <Card>
            <EmptyState
              icon={<NotebookPen size={28} color={NetHocColors.primary} />}
              title="Chưa có ghi chú nào"
              description="Thêm ghi chú theo mốc thời gian video để dễ ôn tập lại trước kỳ thi."
              actionLabel="Tạo ghi chú đầu tiên"
              onAction={startNew}
            />
          </Card>
        ) : (
          lessonNotes.map((note) => (
            <Card key={note.id} className="gap-2.5">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1">
                  <Clock size={12} color={NetHocColors.primary} />
                  <Text className="text-[12px] font-semibold text-primary">
                    {note.timestampLabel}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sửa ghi chú"
                    disabled={save.isPending || remove.isPending}
                    onPress={() => startEdit(note.id, note.timestampLabel, note.content)}
                    hitSlop={8}>
                    <Pencil size={16} color={NetHocColors.primary} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Xóa ghi chú"
                    disabled={save.isPending || remove.isPending}
                    onPress={() => {
                      if (!demo) return remove.mutate(note.id);
                      deleteNote(note.id);
                      showToast('Đã xóa ghi chú', 'info');
                    }}
                    hitSlop={8}>
                    <Trash2 size={16} color={NetHocColors.error} />
                  </Pressable>
                </View>
              </View>

              <Text className="text-[14px] leading-[21px] text-ink-primary">{note.content}</Text>
              <Text className="text-[11px] text-ink-muted">Cập nhật: {note.updatedAt}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
