import { Reading } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { useLocalSearchParams } from 'expo-router';
import { Clock, NotebookPen, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

/**
 * F028 — Ghi chú cá nhân (Mặc định theo mốc thời gian · Rỗng · Đang sửa tại 01:40)
 */
export default function LessonNotesScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Reading />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const lessonId = id ?? 'les-2';

  const notes = useMockDbStore((s) => s.notes);
  const addOrUpdateNote = useMockDbStore((s) => s.addOrUpdateNote);
  const deleteNote = useMockDbStore((s) => s.deleteNote);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [timestamp, setTimestamp] = useState('01:40');
  const [content, setContent] = useState('');

  const lessonNotes = notes.filter((n) => n.lessonId === lessonId);

  const startNew = () => {
    setEditingId(null);
    setTimestamp('01:40');
    setContent('');
    setEditorOpen(true);
  };

  const startEdit = (noteId: string, noteTime: string, noteContent: string) => {
    setEditingId(noteId);
    setTimestamp(noteTime);
    setContent(noteContent);
    setEditorOpen(true);
  };

  const handleSave = () => {
    if (!content.trim()) {
      showPreset('required', 'Vui lòng nhập nội dung ghi chú');
      return;
    }
    addOrUpdateNote(lessonId, timestamp || '01:40', content.trim(), editingId ?? undefined);
    setEditorOpen(false);
    setEditingId(null);
    setContent('');
    showToast('Đã lưu ghi chú bài học', 'success');
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Ghi chú cá nhân"
        subtitle={`${lessonNotes.length} ghi chú`}
        rightSlot={
          <Pressable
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
                  label="Hủy"
                  variant="secondary"
                  size="sm"
                  onPress={() => setEditorOpen(false)}
                />
              </View>
              <View className="flex-1">
                <Button label="Lưu ghi chú" size="sm" onPress={handleSave} />
              </View>
            </View>
          </Card>
        ) : null}

        {lessonNotes.length === 0 ? (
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
                    onPress={() => startEdit(note.id, note.timestampLabel, note.content)}
                    hitSlop={8}>
                    <Pencil size={16} color={NetHocColors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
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
