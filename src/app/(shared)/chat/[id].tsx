import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertTriangle,
  ArrowUpRight,
  Image as ImageIcon,
  Paperclip,
  Send,
  Trash2,
} from 'lucide-react-native';
import React, { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks/db';
import { refreshConversation } from '@/mocks/remote';
import { useAuthStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

/**
 * F088 (Chat 1-1: Mặc định GV/HS, Đang nhập, Lỗi gửi) + F088-D (Xóa tin nhắn) + F088-N (Nhận tin mới)
 */
export default function DirectChatScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const user = useAuthStore((s) => s.user);
  const conversations = useMockDbStore((s) => s.conversations);
  const sendMessage = useMockDbStore((s) => s.sendMessage);
  const retryMessage = useMockDbStore((s) => s.retryMessage);
  const deleteMessage = useMockDbStore((s) => s.deleteMessage);
  const markConversationRead = useMockDbStore((s) => s.markConversationRead);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = user?.role === 'lecturer';
  const mySenderId = user?.id ?? (isLecturer ? 'lec-1' : 'stu-1');
  const mySenderName = user?.fullName ?? (isLecturer ? 'ThS. Trần Quốc Bảo' : 'Nguyễn Minh Anh');

  const conv = useMemo(
    () =>
      conversations.find((c) => c.id === id) ??
      conversations.find((c) => c.type === 'direct' && c.participantIds.includes(mySenderId)) ??
      conversations[0],
    [conversations, id, mySenderId]
  );

  const [draft, setDraft] = useState('');
  const [peerTyping, setPeerTyping] = useState(false);
  const [incomingBanner, setIncomingBanner] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  // While the chat is open: mark it read, and reload it every few seconds so new messages
  // and the other person's "Đã xem" show up without leaving the screen.
  const convId = conv?.id;
  const latestId = conv?.messages.at(-1)?.id;
  useEffect(() => {
    if (!convId) return;
    markConversationRead(convId, isLecturer ? 'lecturer' : 'student');
  }, [convId, latestId, isLecturer, markConversationRead]);
  useEffect(() => {
    if (!convId || APP_CONFIG.useMockApi) return;
    const timer = setInterval(() => {
      refreshConversation(convId).catch(() => undefined);
    }, 4000);
    return () => clearInterval(timer);
  }, [convId]);

  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(timer);
  }, [conv?.messages.length, peerTyping]);

  if (!conv) return null;

  const headerName = isLecturer
    ? conv.studentName ?? conv.title
    : conv.lecturerName ?? 'ThS. Trần Quốc Bảo';
  const headerSubtitle = isLecturer ? 'Xem hồ sơ sinh viên →' : conv.subtitle;
  const peerId = isLecturer ? conv.studentId ?? 'stu-1' : 'lec-1';

  const handleSend = (simulateFail = false) => {
    const text = draft.trim();
    if (!text) return;
    sendMessage(conv.id, mySenderId, mySenderName, text, { failed: simulateFail });
    setDraft('');
    if (simulateFail) {
      showToast('Không gửi được tin nhắn. Chạm để thử lại.', 'error');
    }
  };

  const handleAttachSample = () => {
    sendMessage(
      conv.id,
      mySenderId,
      mySenderName,
      isLecturer ? 'Phieu_bai_tap_bo_sung.pdf · 180 KB' : 'Anh_bai_lam_moi.jpg',
      {
        attachmentType: isLecturer ? 'file' : 'image',
        attachmentName: isLecturer ? 'Phieu_bai_tap_bo_sung.pdf · 180 KB' : 'Anh_bai_lam_moi.jpg',
      }
    );
  };

  const handleSimulateIncoming = () => {
    setMenuOpen(false);
    setPeerTyping(true);
    setTimeout(() => {
      setPeerTyping(false);
      const incomingText = isLecturer
        ? 'Dạ em đã xem tài liệu hướng dẫn và cập nhật lại bài tập rồi ạ!'
        : 'Thầy đã xem bản nháp của em rồi, bố cục và khoảng cách 8pt làm rất tốt nhé!';
      sendMessage(
        conv.id,
        peerId,
        headerName,
        incomingText
      );
      setIncomingBanner(`${headerName}: ${incomingText}`);
      setTimeout(() => setIncomingBanner(null), 4000);
    }, 1000);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* F088-N Incoming Message Toast Banner */}
      {incomingBanner ? (
        <Pressable
          onPress={() => setIncomingBanner(null)}
          className="mx-4 mt-2 flex-row items-center gap-2.5 rounded-[14px] border border-[#bfdbfe] bg-[#dbeafe] px-3.5 py-2.5">
          <View className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />
          <Text className="flex-1 text-[13px] font-semibold text-[#0f172a]" numberOfLines={2}>
            {incomingBanner}
          </Text>
        </Pressable>
      ) : null}

      {/* Header */}
      <View className="h-[60px] flex-row items-center gap-3 border-b border-[#f1f5f9] bg-white px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Pressable
          onPress={() => {
            if (isLecturer) {
              router.push({
                pathname: ROUTES.LECTURER_CLASS.STUDENT_PROFILE,
                params: { id: conv.studentId ?? 'stu-1', classId: conv.classId ?? 'cls-ux01' },
              });
            }
          }}
          className="flex-1">
          <Text className="text-[16px] font-bold text-[#0f172a]" numberOfLines={1}>
            {headerName}
          </Text>
          <Text className="text-[12px] text-[#475569]" numberOfLines={1}>
            {headerSubtitle}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMenuOpen(true)}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        className="flex-1 bg-[#f8fafc]"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16, gap: 12 }}
          showsVerticalScrollIndicator={false}>
          <Text className="text-[12px] text-[#475569]">Thứ Tư, 14/10/2026</Text>

          {conv.messages.map((msg) => {
            const isMine = msg.senderId === mySenderId;
            return (
              <View
                key={msg.id}
                className={isMine ? 'items-end gap-1' : 'items-start gap-1'}>
                <Pressable
                  onLongPress={() => setDeleteTargetId(msg.id)}
                  onPress={() => {
                    if (msg.failed) {
                      retryMessage(conv.id, msg.id);
                      showToast('Đã gửi lại tin nhắn thành công', 'success');
                    } else if (isMine) {
                      setDeleteTargetId(msg.id);
                    }
                  }}
                  className={`max-w-[82%] rounded-[18px] px-4 py-3 ${
                    isMine
                      ? msg.failed
                        ? 'bg-[#b91c1c]'
                        : 'bg-[#2563eb]'
                      : 'border border-[#e2e8f0] bg-white'
                  }`}>
                  {msg.attachmentType === 'image' ? (
                    <View className="flex-row items-center gap-2 rounded-[10px] bg-[#dbeafe] px-3 py-4">
                      <ImageIcon size={18} color={NetHocColors.primary} />
                      <Text className="text-[13px] font-medium text-[#0f172a]">
                        {msg.attachmentName ?? msg.content}
                      </Text>
                    </View>
                  ) : msg.attachmentType === 'file' ? (
                    <View className="flex-row items-center gap-2">
                      <ArrowUpRight size={16} color={isMine ? '#ffffff' : NetHocColors.primary} />
                      <Text
                        className={`text-[14px] font-medium ${
                          isMine ? 'text-white' : 'text-[#0f172a]'
                        }`}>
                        {msg.attachmentName ?? msg.content}
                      </Text>
                    </View>
                  ) : (
                    <Text
                      className={`text-[14px] leading-[21px] ${
                        isMine ? 'text-white' : 'text-[#0f172a]'
                      }`}>
                      {msg.content}
                    </Text>
                  )}
                </Pressable>

                {msg.failed ? (
                  <Pressable
                    onPress={() => {
                      retryMessage(conv.id, msg.id);
                      showToast('Đã gửi lại tin nhắn thành công', 'success');
                    }}
                    className="flex-row items-center gap-1">
                    <AlertTriangle size={12} color="#b91c1c" />
                    <Text className="text-[11px] font-semibold text-[#b91c1c]">
                      Không gửi được · Thử lại
                    </Text>
                  </Pressable>
                ) : (
                  <Text className="text-[11px] text-[#64748b]">
                    {msg.time}
                    {isMine && msg.seen ? ' · Đã xem' : ''}
                  </Text>
                )}
              </View>
            );
          })}

          {/* Typing indicator (F088 Đang nhập) */}
          {peerTyping ? (
            <View className="items-start">
              <View className="rounded-[18px] border border-[#e2e8f0] bg-white px-4 py-2.5">
                <Text className="text-[13px] italic text-[#475569]">
                  {headerName} đang nhập…
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {/* Compose Bar matching Figma F088 */}
        <View className="flex-row items-center gap-2.5 border-t border-[#e2e8f0] bg-white px-4 py-3">
          <Pressable
            onPress={handleAttachSample}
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
              onSubmitEditing={() => handleSend(false)}
            />
          </View>

          <Pressable
            onPress={() => handleSend(false)}
            className={`h-[44px] w-[44px] items-center justify-center rounded-full ${
              draft.trim() ? 'bg-[#2563eb]' : 'bg-[#dbeafe]'
            }`}>
            <Send size={18} color={draft.trim() ? '#ffffff' : '#475569'} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* F088-D: Delete Message Confirmation Modal matching Figma 759:22821 */}
      <Modal
        visible={deleteTargetId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteTargetId(null)}>
        <View className="flex-1 items-center justify-center bg-[#0f172a]/50 px-5">
          <View className="w-full gap-4 rounded-[20px] bg-white p-6">
            <View className="flex-row items-center gap-3">
              <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-[#fee2e2]">
                <Trash2 size={20} color="#dc2626" />
              </View>
              <Text className="flex-1 text-[18px] font-bold text-[#0f172a]">
                Xóa tin nhắn này?
              </Text>
            </View>
            <Text className="text-[14px] leading-[20px] text-[#475569]">
              Tin nhắn sẽ bị xóa vĩnh viễn và không thể khôi phục.
            </Text>
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setDeleteTargetId(null)}
                className="h-[48px] flex-1 items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
                <Text className="text-[14px] font-semibold text-[#2563eb]">Hủy</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (deleteTargetId) {
                    deleteMessage(conv.id, deleteTargetId);
                    showToast('Đã xóa tin nhắn', 'info');
                  }
                  setDeleteTargetId(null);
                }}
                className="h-[48px] flex-1 items-center justify-center rounded-[12px] bg-[#dc2626]">
                <Text className="text-[14px] font-semibold text-white">Xóa tin nhắn</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Prototype Simulation Menu (F088 states) */}
      <BottomSheet visible={menuOpen} title="Tùy chọn hội thoại" onClose={() => setMenuOpen(false)}>
        <View className="gap-2 pb-2">
          <Pressable
            onPress={handleSimulateIncoming}
            className="rounded-[12px] bg-[#f8fafc] p-3.5">
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              Mô phỏng đang nhập & nhận tin mới (F088-N)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMenuOpen(false);
              sendMessage(
                conv.id,
                mySenderId,
                mySenderName,
                'Em kiểm tra lại ví dụ 2 trang 14 nhé.',
                { failed: true }
              );
            }}
            className="rounded-[12px] bg-[#f8fafc] p-3.5">
            <Text className="text-[14px] font-semibold text-[#b91c1c]">
              Mô phỏng lỗi gửi tin nhắn (F088 Lỗi gửi)
            </Text>
          </Pressable>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
