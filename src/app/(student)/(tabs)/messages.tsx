import { Inbox } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore } from '@/store';
import { cn } from '@/utils';

/**
 * F087 — Tin nhắn — Danh sách (HS) khớp Figma node 759:22181
 */
export default function StudentMessagesTab() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Inbox />;
}
function DemoScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [query, setQuery] = useState('');
  const user = useAuthStore((s) => s.user);
  const conversations = useMockDbStore((s) => s.conversations);
  const markConversationRead = useMockDbStore((s) => s.markConversationRead);

  const studentId = user?.role === 'student' ? user.id : 'stu-1';
  const myConversations = conversations.filter((c) => c.participantIds.includes(studentId));

  const visible = myConversations.filter((c) => {
    const matchTab = tab === 'all' || c.unreadForStudent > 0;
    const displayName = c.type === 'direct' ? c.lecturerName ?? c.title : c.title;
    const matchQuery =
      !query.trim() ||
      displayName.toLowerCase().includes(query.toLowerCase()) ||
      c.subtitle.toLowerCase().includes(query.toLowerCase());
    return matchTab && matchQuery;
  });

  const unreadCount = myConversations.filter((c) => c.unreadForStudent > 0).length;

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      {/* Blue Header matching Figma F087 (HS) */}
      <View
        className="bg-primary pb-5"
        style={{ paddingTop: Math.max(insets.top, 14) }}>
        <View className="gap-1.5 px-5 pt-2">
          <Text className="text-[11px] font-bold tracking-[0.8px] text-white/90">NÉT HỌC</Text>
          <Text className="text-[28px] font-bold text-white">Tin nhắn</Text>
          <Text className="text-[14px] text-white/90">Giữ kết nối, cùng nhau tiến bộ.</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Pill Search Bar */}
        <View className="h-[46px] flex-row items-center gap-2.5 rounded-full border border-border bg-surface px-4">
          <Search size={18} color={NetHocColors.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm cuộc trò chuyện"
            placeholderTextColor={NetHocColors.textMuted}
            className="flex-1 text-[14px] text-ink-primary"
          />
        </View>

        {/* Underline Tabs */}
        <View className="flex-row border-b border-border">
          <Pressable
            onPress={() => setTab('all')}
            className={cn(
              'flex-1 items-center border-b-2 pb-3',
              tab === 'all' ? 'border-primary' : 'border-transparent'
            )}>
            <Text
              className={cn(
                'text-[14px] font-semibold',
                tab === 'all' ? 'text-primary' : 'text-ink-secondary'
              )}>
              Tất cả ({myConversations.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('unread')}
            className={cn(
              'flex-1 items-center border-b-2 pb-3',
              tab === 'unread' ? 'border-primary' : 'border-transparent'
            )}>
            <Text
              className={cn(
                'text-[14px] font-semibold',
                tab === 'unread' ? 'text-primary' : 'text-ink-secondary'
              )}>
              Chưa đọc ({unreadCount})
            </Text>
          </Pressable>
        </View>

        <View className="gap-3">
          {visible.map((conv) => {
            const lastMsg = conv.messages[conv.messages.length - 1];
            const displayName = conv.type === 'direct' ? conv.lecturerName ?? conv.title : conv.title;
            return (
              <Pressable
                key={conv.id}
                onPress={() => {
                  markConversationRead(conv.id, 'student');
                  router.push({
                    pathname:
                      conv.type === 'group'
                        ? ROUTES.SHARED.CHAT_GROUP
                        : ROUTES.SHARED.CHAT_DIRECT,
                    params: { id: conv.id },
                  });
                }}
                className="flex-row items-center gap-3.5 rounded-[18px] bg-surface p-4 active:opacity-90">
                <Avatar name={displayName} size="md" />
                <View className="flex-1 gap-0.5">
                  <Text className="text-[15px] font-bold text-ink-primary" numberOfLines={1}>
                    {displayName}
                  </Text>
                  <Text className="text-[13px] text-ink-secondary" numberOfLines={1}>
                    {lastMsg?.content ?? conv.subtitle}
                  </Text>
                  {conv.type === 'group' ? (
                    <Text className="text-[11px] text-ink-muted">{conv.subtitle}</Text>
                  ) : null}
                </View>

                <View className="items-end gap-1.5">
                  <Text className="text-[11px] text-ink-secondary">{lastMsg?.time ?? '09:35'}</Text>
                  {conv.unreadForStudent > 0 ? (
                    <View className="h-6 min-w-[24px] items-center justify-center rounded-full bg-primary px-1.5">
                      <Text className="text-[11px] font-bold text-white">
                        {conv.unreadForStudent}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text className="text-[12px] text-ink-secondary">
          Chỉ thành viên lớp có thể tham gia trò chuyện.
        </Text>
      </ScrollView>
    </View>
  );
}
