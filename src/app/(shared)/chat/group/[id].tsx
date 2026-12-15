import { ChatPage } from '@/features/messages';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Bell, Lock, Paperclip, Send } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

/**
 * F089 — Chat nhóm (Mặc định GV, Chat tắt GV, Mặc định HS)
 */
export default function GroupChatScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <ChatPage />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const user = useAuthStore((s) => s.user);
  const conversations = useMockDbStore((s) => s.conversations);
  const sendMessage = useMockDbStore((s) => s.sendMessage);
  const toggleGroupChatDisabled = useMockDbStore((s) => s.toggleGroupChatDisabled);
  const pinGroupMessage = useMockDbStore((s) => s.pinGroupMessage);
  const deleteMessage = useMockDbStore((s) => s.deleteMessage);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = user?.role === 'lecturer';
  const mySenderId = user?.id ?? (isLecturer ? 'lec-1' : 'stu-1');
  const mySenderName = user?.fullName ?? (isLecturer ? 'ThS. Trần Quốc Bảo' : 'Nguyễn Minh Anh');

  const conv = useMemo(
    () =>
      conversations.find((c) => c.id === id) ??
      conversations.find((c) => c.type === 'group' && c.participantIds.includes(mySenderId)) ??
      conversations[0],
    [conversations, id, mySenderId]
  );

  const [draft, setDraft] = useState('');

  if (!conv) return null;

  const chatDisabled = Boolean(conv.chatDisabled);
  const canSend = isLecturer || !chatDisabled;

  const handleSend = () => {
    const text = draft.trim();
    if (!text || !canSend) return;
    sendMessage(conv.id, mySenderId, mySenderName, text);
    setDraft('');
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="h-[60px] flex-row items-center gap-3 border-b border-[#f1f5f9] bg-white px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-[16px] font-bold text-[#0f172a]" numberOfLines={1}>
            {conv.title}
          </Text>
          <Text className="text-[12px] text-[#475569]" numberOfLines={1}>
            {conv.subtitle}
          </Text>
        </View>
        <View className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1 bg-[#f8fafc]"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 14 }}
          showsVerticalScrollIndicator={false}>
          {/* Pinned Announcement Banner */}
          {conv.pinnedTitle ? (
            <View className="flex-row items-start gap-3 rounded-[16px] bg-[#dbeafe] p-3.5">
              <Bell size={18} color="#475569" />
              <View className="flex-1 gap-0.5">
                <Text className="text-[14px] font-bold text-[#0f172a]">{conv.pinnedTitle}</Text>
                <Text className="text-[13px] text-[#475569]">{conv.pinnedContent}</Text>
              </View>
            </View>
          ) : null}

          {/* Lecturer Moderation Bar matching Figma F089 */}
          {isLecturer ? (
            <View className="flex-row items-center gap-5 px-1">
              <Pressable
                onPress={() => {
                  toggleGroupChatDisabled(conv.id);
                  showToast(
                    !chatDisabled
                      ? 'Đã tắt chat cho sinh viên trong nhóm'
                      : 'Đã bật lại chat cho cả lớp',
                    'info'
                  );
                }}
                hitSlop={8}>
                <Text className="text-[14px] font-bold text-[#2563eb]">
                  {chatDisabled ? 'Bật chat' : 'Tắt chat'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  const last = conv.messages[conv.messages.length - 1];
                  if (last) {
                    pinGroupMessage(conv.id, `Đã ghim · ${last.senderName}`, last.content);
                    showToast('Đã ghim tin nhắn mới nhất lên đầu nhóm', 'success');
                  }
                }}
                hitSlop={8}>
                <Text className="text-[14px] font-bold text-[#2563eb]">Ghim tin</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  const last = conv.messages[conv.messages.length - 1];
                  if (last) {
                    deleteMessage(conv.id, last.id);
                    showToast('Đã xóa tin nhắn gần nhất', 'info');
                  }
                }}
                hitSlop={8}>
                <Text className="text-[14px] font-bold text-[#b91c1c]">Xóa tin</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Chat Disabled Status Banner (F089 Chat tắt) */}
          {chatDisabled ? (
            <View className="flex-row items-center gap-2.5 rounded-[14px] bg-[#fef3c7] px-3.5 py-3">
              <Lock size={16} color="#a45309" />
              <Text className="flex-1 text-[13px] font-semibold text-[#a45309]">
                {isLecturer
                  ? 'Chat nhóm đang tắt. Chỉ giảng viên có thể gửi thông báo.'
                  : 'Giảng viên đã tạm tắt chat nhóm.'}
              </Text>
            </View>
          ) : null}

          <Text className="text-[12px] text-[#475569]">Hôm nay · 14/10/2026</Text>

          {/* Messages */}
          {conv.messages.map((msg) => {
            const isMine = msg.senderId === mySenderId;
            const initials = msg.senderName
              .split(/\s+/)
              .slice(-2)
              .map((p) => p[0])
              .join('')
              .toUpperCase();

            if (isMine) {
              return (
                <View key={msg.id} className="items-end gap-1">
                  <View className="max-w-[82%] rounded-[18px] bg-[#2563eb] px-4 py-3">
                    <Text className="text-[14px] leading-[21px] text-white">{msg.content}</Text>
                  </View>
                  <Text className="text-[11px] text-[#64748b]">{msg.time}</Text>
                </View>
              );
            }

            return (
              <View key={msg.id} className="items-start gap-1.5">
                <View className="flex-row items-center gap-2.5">
                  <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-[#dbeafe]">
                    <Text className="text-[12px] font-bold text-[#0f172a]">{initials}</Text>
                  </View>
                  <Text className="text-[13px] font-semibold text-[#475569]">{msg.senderName}</Text>
                </View>
                <View className="max-w-[82%] rounded-[18px] border border-[#e2e8f0] bg-white px-4 py-3">
                  <Text className="text-[14px] leading-[21px] text-[#0f172a]">{msg.content}</Text>
                </View>
                <Text className="text-[11px] text-[#64748b]">{msg.time}</Text>
              </View>
            );
          })}
        </ScrollView>

        {/* Bottom Compose Bar */}
        <View className="flex-row items-center gap-2.5 border-t border-[#e2e8f0] bg-white px-4 py-3">
          {canSend ? (
            <>
              <Pressable
                onPress={() => showToast('Đã đính kèm tài liệu vào nhóm lớp', 'info')}
                hitSlop={8}
                className="h-[40px] w-[40px] items-center justify-center">
                <Paperclip size={20} color="#475569" />
              </Pressable>
              <View className="h-[44px] flex-1 justify-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-4">
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Nhập tin nhắn..."
                  placeholderTextColor="#64748b"
                  className="text-[14px] text-[#0f172a]"
                  onSubmitEditing={handleSend}
                />
              </View>
              <Pressable
                onPress={handleSend}
                className={`h-[44px] w-[44px] items-center justify-center rounded-full ${
                  draft.trim() ? 'bg-[#2563eb]' : 'bg-[#dbeafe]'
                }`}>
                <Send size={18} color={draft.trim() ? '#ffffff' : NetHocColors.textSecondary} />
              </Pressable>
            </>
          ) : (
            <View className="h-[44px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#f1f5f9]">
              <Lock size={15} color="#64748b" />
              <Text className="text-[13px] font-medium text-[#64748b]">
                Chat nhóm hiện đang tạm tắt
              </Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
