import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Calendar, Paperclip } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { getInitials } from '@/features/lecturer/mockData';
import { type MockLeaveRequest, useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type LeaveTab = 'pending' | 'processed';

/**
 * F061 — Duyệt đơn xin nghỉ khớp Figma node 759:27715
 * Đồng bộ trực tiếp với useMockDbStore.leaveRequests (cập nhật ngay sang màn hình SV F049)
 */
export default function LeaveApprovalsScreen() {
  const leaveRequests = useMockDbStore((s) => s.leaveRequests);
  const updateLeaveStatus = useMockDbStore((s) => s.updateLeaveStatus);
  const showToast = useToastStore((s) => s.show);

  const [activeTab, setActiveTab] = useState<LeaveTab>('pending');

  const pendingItems = useMemo(
    () => leaveRequests.filter((lv) => lv.status === 'pending'),
    [leaveRequests]
  );

  const processedItems = useMemo(
    () => leaveRequests.filter((lv) => lv.status !== 'pending'),
    [leaveRequests]
  );

  const handleDecision = (item: MockLeaveRequest, decision: 'approved' | 'rejected') => {
    updateLeaveStatus(item.id, decision);
    showToast(
      decision === 'approved'
        ? `Đã duyệt đơn xin nghỉ của ${item.studentName}`
        : `Đã từ chối đơn xin nghỉ của ${item.studentName}`,
      decision === 'approved' ? 'success' : 'info'
    );
  };

  const renderStatusBadge = (status: MockLeaveRequest['status']) => {
    if (status === 'approved') return <Badge label="Đã duyệt" tone="success" />;
    if (status === 'rejected') return <Badge label="Đã từ chối" tone="danger" />;
    if (status === 'cancelled') return <Badge label="SV đã hủy" tone="neutral" />;
    return <Badge label="Chờ duyệt" tone="warning" />;
  };

  const visibleList = activeTab === 'pending' ? pendingItems : processedItems;

  return (
    <ScreenContainer className="bg-background">
      {/* Header matching Figma F061 */}
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <Text className="text-[16px] font-bold text-ink-primary">Duyệt đơn xin nghỉ</Text>
      </View>

      {/* Segmented Pills matching Figma F061 */}
      <View className="flex-row gap-2.5 px-5 pb-3 pt-2">
        <Pressable
          onPress={() => setActiveTab('pending')}
          className={cn(
            'flex-1 items-center rounded-full py-2.5',
            activeTab === 'pending' ? 'bg-primary' : 'bg-surface'
          )}>
          <Text
            className={cn(
              'text-[13px] font-semibold',
              activeTab === 'pending' ? 'text-white' : 'text-ink-secondary'
            )}>
            Chờ duyệt ({pendingItems.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('processed')}
          className={cn(
            'flex-1 items-center rounded-full py-2.5',
            activeTab === 'processed' ? 'bg-primary' : 'bg-surface'
          )}>
          <Text
            className={cn(
              'text-[13px] font-semibold',
              activeTab === 'processed' ? 'text-white' : 'text-ink-secondary'
            )}>
            Đã xử lý ({processedItems.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28, gap: 14 }}
        showsVerticalScrollIndicator={false}>
        {visibleList.length === 0 ? (
          <EmptyState
            title={
              activeTab === 'pending'
                ? 'Không còn đơn nào chờ duyệt'
                : 'Chưa có đơn đã xử lý'
            }
            description={
              activeTab === 'pending'
                ? 'Tất cả đơn xin nghỉ của sinh viên đã được xử lý xong.'
                : 'Các đơn sau khi bạn duyệt hoặc từ chối sẽ xuất hiện tại đây.'
            }
          />
        ) : (
          visibleList.map((item) => (
            <View key={item.id} className="gap-3.5 rounded-[20px] bg-surface p-4">
              {/* Top row: Avatar + Student Name + Class/Status */}
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
                  <Text className="text-[14px] font-bold text-primary">
                    {getInitials(item.studentName)}
                  </Text>
                </View>

                <View className="flex-1">
                  <Text className="text-[15px] font-bold text-ink-primary">
                    {item.studentName}
                  </Text>
                  <Text className="text-[12px] text-ink-secondary" numberOfLines={1}>
                    {item.className} · Gửi {item.createdAt}
                  </Text>
                </View>

                {renderStatusBadge(item.status)}
              </View>

              {/* Date + Reason box */}
              <View className="gap-2 rounded-[14px] bg-background p-3.5">
                <View className="flex-row items-center gap-1.5">
                  <Calendar size={14} color={NetHocColors.primary} />
                  <Text className="text-[12px] font-semibold text-primary">
                    Xin nghỉ buổi ngày {item.sessionDate}
                  </Text>
                </View>
                <Text className="text-[14px] leading-[20px] text-ink-primary">
                  {item.reason}
                </Text>

                {/* Attachment pill matching Figma F061 */}
                <Pressable
                  onPress={() => showToast('Đang mở tệp minh chứng đính kèm…', 'info')}
                  className="mt-1 flex-row items-center gap-1.5 self-start rounded-full bg-primary-soft px-3 py-1.5">
                  <Paperclip size={13} color={NetHocColors.primary} />
                  <Text className="text-[12px] font-semibold text-primary">
                    Giấy_xác_nhận_minh_chứng.pdf
                  </Text>
                </Pressable>
              </View>

              {/* Action buttons for pending items */}
              {item.status === 'pending' ? (
                <View className="flex-row gap-2.5">
                  <Pressable
                    onPress={() => handleDecision(item, 'approved')}
                    className="flex-1 items-center rounded-[12px] bg-primary py-2.5 active:opacity-85">
                    <Text className="text-[14px] font-semibold text-white">Duyệt</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDecision(item, 'rejected')}
                    className="flex-1 items-center rounded-[12px] bg-[#fee2e2] py-2.5 active:opacity-85">
                    <Text className="text-[14px] font-semibold text-[#b91c1c]">Từ chối</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
