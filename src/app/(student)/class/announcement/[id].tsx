import { useLocalSearchParams } from 'expo-router';
import { FileText, Send } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Avatar, Card } from '@/components/ui';
import { AttachmentList } from '@/components/documents/AttachmentList';
import { APP_CONFIG } from '@/constants/config';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';

/**
 * F017 — Chi tiết thông báo — Nội dung và bình luận
 */
export default function AnnouncementDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [draft, setDraft] = useState('');

  const announcements = useMockDbStore((s) => s.announcements);
  const addComment = useMockDbStore((s) => s.addComment);
  const user = useAuthStore((s) => s.user);
  const showPreset = useToastStore((s) => s.showPreset);

  const announcement = announcements.find((a) => a.id === id) ?? announcements[0];

  const handleSend = () => {
    if (!draft.trim()) {
      showPreset('required', 'Vui lòng nhập nội dung bình luận');
      return;
    }
    addComment(announcement.id, user?.fullName ?? 'Nguyễn Minh Anh', draft.trim());
    setDraft('');
    showPreset('comment');
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Chi tiết thông báo" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1 px-5 pt-4"
          contentContainerStyle={{ paddingBottom: 24, gap: 16 }}>
          <Card className="gap-3">
            <View className="flex-row items-center gap-2.5">
              <Avatar name={announcement.authorName} size="md" />
              <View className="flex-1">
                <Text className="text-[15px] font-bold text-ink-primary">
                  {announcement.authorName}
                </Text>
                <Text className="text-[12px] text-ink-secondary">{announcement.createdAt}</Text>
              </View>
            </View>

            <Text className="text-[17px] font-bold text-ink-primary">{announcement.title}</Text>
            <Text className="text-[14px] leading-[22px] text-ink-secondary">
              {announcement.content}
            </Text>

            {APP_CONFIG.useMockApi ? (
              <Pressable
                onPress={() => showPreset('pdf')}
                className="flex-row items-center gap-2.5 rounded-[12px] border border-border bg-background p-3">
                <FileText size={18} color={NetHocColors.primary} />
                <View className="flex-1">
                  <Text className="text-[13px] font-semibold text-ink-primary">
                    Tu_duy_thiet_ke.pdf
                  </Text>
                  <Text className="text-[11px] text-ink-secondary">Nhấn để lưu về thiết bị</Text>
                </View>
              </Pressable>
            ) : (
              <AttachmentList kind="announcement" resourceId={announcement.id} />
            )}
          </Card>

          <View className="gap-3">
            <Text className="text-[14px] font-bold text-ink-primary">
              Bình luận ({announcement.comments.length})
            </Text>

            {announcement.comments.map((cmt) => (
              <Card key={cmt.id} className="gap-1.5 p-3.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[13px] font-semibold text-ink-primary">
                    {cmt.authorName}
                  </Text>
                  <Text className="text-[11px] text-ink-secondary">{cmt.createdAt}</Text>
                </View>
                <Text className="text-[13px] leading-[19px] text-ink-secondary">{cmt.content}</Text>
              </Card>
            ))}
          </View>
        </ScrollView>

        <View className="flex-row items-center gap-2 border-t border-border bg-surface px-4 py-3">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Viết bình luận cho lớp..."
            placeholderTextColor={NetHocColors.textMuted}
            className="h-11 flex-1 rounded-[12px] border border-border bg-background px-3.5 text-[14px] text-ink-primary"
          />
          <Pressable
            onPress={handleSend}
            className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary active:bg-primary-dark">
            <Send size={18} color={NetHocColors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
