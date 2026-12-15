import { NewChat, type ConversationSummary } from '@/features/messages/Community';
import { useResource } from '@/services/api/resources';
import { useClasses } from '@/features/classes/services';
import { Result } from '@/components/layout/Resource';
import { BottomSheet, Button, SkeletonCard , Avatar } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useAuthStore } from '@/store';
import { cn } from '@/utils';

/**
 * F087 — Tin nhắn — Danh sách (HS) khớp Figma node 759:22181
 */
export default function StudentMessagesTab() {
  const demo = APP_CONFIG.useMockApi;
  const { id: userId } = useAuthStore((s) => s.user) ?? {};
  const conversations = useMockDbStore((s) => s.conversations);
  const markConversationRead = useMockDbStore((s) => s.markConversationRead);
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [query, setQuery] = useState('');
  const [skip, setSkip] = useState(0);
  const [creating, setCreating] = useState(false);
  const [selectedClass, selectClass] = useState('');
  const roster = useClasses('', 0, false, !demo && creating);
  const inbox = useResource<ConversationSummary[]>('/conversations?skip=' + skip, !demo, 15000);
  const actor = userId ?? 'stu-1';
  const insets = useSafeAreaInsets();
  const myConversations = demo
    ? conversations.filter((c) => c.participantIds.includes(actor))
    : (inbox.data ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        lecturerName: c.title,
        type: c.group ? 'group' : 'direct',
        subtitle: c.className,
        initials: c.title.trim().split(/\s+/).slice(-2).map((n) => n[0]).join('').toUpperCase(),
        unreadForStudent: c.unreadCount,
        messages: c.latest ? [{
          senderId: c.latest.senderId,
          senderName: c.latest.senderId === actor ? 'Bạn' : c.latest.sender.fullName,
          content: c.latest.deleted ? 'Đã xóa' : c.latest.content,
          time: new Date(c.latest.createdAt).toLocaleTimeString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit',
          }),
        }] : [],
      }));
  const unreadCount = myConversations.filter((c) => c.unreadForStudent > 0).length;
  const normalized = query.trim().toLowerCase();
  const visible = myConversations.filter((c) => {

    const matchesTab = tab === 'all' || c.unreadForStudent > 0;
    return matchesTab && [c.title, c.subtitle, c.messages.at(-1)?.content ?? '']
      .some((v) => v.toLowerCase().includes(normalized));
  });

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

        {!demo && inbox.error ? <Result query={inbox}>{() => null}</Result> : null}
        {!demo && inbox.isLoading && <SkeletonCard />}
        <View className="gap-3">
          {visible.map((conv) => {
            const lastMsg = conv.messages[conv.messages.length - 1];
            const displayName = conv.type === 'direct' ? conv.lecturerName ?? conv.title : conv.title;
            return (
              <Pressable
                key={conv.id}
                onPress={() => {
                  if (demo) markConversationRead(conv.id, 'student');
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
                  <Text className="text-[11px] text-ink-secondary">{lastMsg?.time ?? (demo ? '09:35' : '')}</Text>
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
        {!demo && skip > 0 && <Button label="Trang trước" variant="ghost" onPress={() => setSkip(skip - 50)} />}
        {!demo && inbox.data?.length === 50 && <Button label="Trang sau" variant="ghost" onPress={() => setSkip(skip + 50)} />}
        {!demo && <Button label="Trò chuyện theo lớp" variant="outline" onPress={() => setCreating(true)} />}
      </ScrollView>
      {!demo && <BottomSheet visible={creating} title="Trò chuyện theo lớp" onClose={() => { setCreating(false); selectClass(''); }}>
        <ScrollView style={{ maxHeight: 400 }} contentContainerStyle={{ gap: 8 }}>
          {selectedClass ? <NewChat id={selectedClass} onOpen={() => { setCreating(false); selectClass(''); }} /> : (
            <Result query={roster}>
              {(rows) => rows.map((c) => <Button key={c.id} label={c.name} variant="soft" onPress={() => selectClass(c.id)} />)}
            </Result>
          )}
        </ScrollView>
      </BottomSheet>}
    </View>
  );
}
