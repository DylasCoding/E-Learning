import { Inbox } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { MessageSquare, Search } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useDevScenarioStore } from '@/store';

/**
 * F087 — Tin nhắn — Danh sách (GV) & Trống (GV) khớp Figma 759:22075 & 759:22152
 */
export default function LecturerMessagesTab() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Inbox />;
}
function DemoScreen() {
  const user = useAuthStore((s) => s.user);
  const conversations = useMockDbStore((s) => s.conversations);
  const markConversationRead = useMockDbStore((s) => s.markConversationRead);
  const scenario = useDevScenarioStore((s) => s.scenario);

  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [query, setQuery] = useState('');

  const lecturerId = user?.role === 'lecturer' ? user.id : 'lec-1';

  const myConversations = useMemo(
    () => conversations.filter((c) => c.participantIds.includes(lecturerId)),
    [conversations, lecturerId]
  );

  const unreadCount = useMemo(
    () => myConversations.filter((c) => c.unreadForLecturer > 0).length,
    [myConversations]
  );

  const visible = useMemo(() => {
    if (scenario === 'empty') return [];
    const q = query.trim().toLowerCase();
    return myConversations.filter((c) => {
      const matchTab = tab === 'all' || c.unreadForLecturer > 0;
      const lastText = c.messages[c.messages.length - 1]?.content ?? '';
      const matchQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        lastText.toLowerCase().includes(q);
      return matchTab && matchQuery;
    });
  }, [myConversations, tab, query, scenario]);

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32, gap: 18 }}
        showsVerticalScrollIndicator={false}>
        {/* Catalog Header matching Figma F087 (GV) */}
        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] font-bold tracking-wide text-[#2563eb]">NÉT HỌC</Text>
            <View className="rounded-full bg-[#7dd3fc] px-3 py-0.5">
              <Text className="text-[12px] font-bold text-[#0f172a]">Giảng viên</Text>
            </View>
          </View>
          <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.8px] text-[#0f172a]">
            Tin nhắn
          </Text>
          <Text className="text-[14px] text-[#475569]">Giữ kết nối, cùng nhau tiến bộ.</Text>
        </View>

        {/* Pill Search Bar */}
        <View className="h-[48px] flex-row items-center gap-2.5 rounded-full border border-[#e2e8f0] bg-white px-4">
          <Search size={18} color={NetHocColors.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm cuộc trò chuyện"
            placeholderTextColor="#475569"
            className="flex-1 text-[14px] text-[#0f172a]"
          />
        </View>

        {/* Underline Tabs */}
        <View className="flex-row border-b border-[#e2e8f0]">
          <Pressable
            onPress={() => setTab('all')}
            className="relative h-[44px] flex-1 items-center justify-center">
            <Text
              className={`text-[14px] ${
                tab === 'all' ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
              }`}>
              Tất cả ({myConversations.length})
            </Text>
            {tab === 'all' ? (
              <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
            ) : null}
          </Pressable>

          <Pressable
            onPress={() => setTab('unread')}
            className="relative h-[44px] flex-1 items-center justify-center">
            <Text
              className={`text-[14px] ${
                tab === 'unread' ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
              }`}>
              Chưa đọc ({unreadCount})
            </Text>
            {tab === 'unread' ? (
              <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
            ) : null}
          </Pressable>
        </View>

        {/* Conversations List or Empty State (F087 Trống GV) */}
        {visible.length === 0 ? (
          <View className="mt-4 items-center gap-3 rounded-[20px] bg-white p-6">
            <View className="h-[48px] w-[48px] items-center justify-center rounded-[14px] bg-[#dbeafe]">
              <MessageSquare size={22} color={NetHocColors.primary} />
            </View>
            <Text className="text-center text-[18px] font-bold text-[#0f172a]">
              Chưa có cuộc trò chuyện nào
            </Text>
            <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
              Tin nhắn từ sinh viên và các nhóm lớp giảng dạy sẽ xuất hiện tại đây.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {visible.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const previewText = lastMsg
                ? lastMsg.senderId === 'lec-1' && conv.type === 'direct'
                  ? `Bạn: ${lastMsg.content}`
                  : conv.type === 'group' && !lastMsg.content.startsWith(lastMsg.senderName)
                    ? `${lastMsg.senderName}: ${lastMsg.content}`
                    : lastMsg.content
                : conv.subtitle;

              return (
                <Pressable
                  key={conv.id}
                  onPress={() => {
                    markConversationRead(conv.id, 'lecturer');
                    router.push({
                      pathname:
                        conv.type === 'group'
                          ? ROUTES.SHARED.CHAT_GROUP
                          : ROUTES.SHARED.CHAT_DIRECT,
                      params: { id: conv.id },
                    });
                  }}
                  className="flex-row items-center gap-3.5 rounded-[20px] bg-white p-4 active:opacity-90">
                  <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#dbeafe]">
                    <Text className="text-[13px] font-bold text-[#0f172a]">{conv.initials}</Text>
                  </View>

                  <View className="flex-1 gap-0.5">
                    <Text className="text-[15px] font-bold text-[#0f172a]" numberOfLines={1}>
                      {conv.title}
                    </Text>
                    <Text className="text-[13px] leading-[19px] text-[#475569]" numberOfLines={2}>
                      {previewText}
                    </Text>
                    {conv.type === 'group' ? (
                      <Text className="pt-0.5 text-[11px] text-[#64748b]">{conv.subtitle}</Text>
                    ) : null}
                  </View>

                  <View className="items-end gap-2">
                    <Text className="text-[12px] text-[#475569]">{lastMsg?.time ?? '09:35'}</Text>
                    {conv.unreadForLecturer > 0 ? (
                      <View className="h-[24px] min-w-[24px] items-center justify-center rounded-full bg-[#2563eb] px-1.5">
                        <Text className="text-[12px] font-bold text-white">
                          {conv.unreadForLecturer}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Quick Q&A & Calendar shortcuts for Lecturer */}
        <View className="flex-row gap-2.5 pt-1">
          <Pressable
            onPress={() => router.push(ROUTES.SHARED.QA_LIST)}
            className="h-[44px] flex-1 items-center justify-center rounded-full border border-[#2563eb] bg-white">
            <Text className="text-[13px] font-semibold text-[#2563eb]">Hỏi đáp bài học</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push(ROUTES.SHARED.CALENDAR)}
            className="h-[44px] flex-1 items-center justify-center rounded-full border border-[#2563eb] bg-white">
            <Text className="text-[13px] font-semibold text-[#2563eb]">Lịch dạy tháng</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
