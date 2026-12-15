import { LearningView } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CheckCheck, Paperclip } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore, type MockLeaveRequest } from '@/mocks/db';
import { useAuthStore, useToastStore } from '@/store';
import { getInitials } from '@/features/lecturer/mockData';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const ATTACHMENT_NAME_MAP: Record<number, string> = {
  0: 'Giấy khám bệnh.jpg',
  1: 'Lịch hẹn khám.pdf',
  2: 'Don_xin_phep_gia_dinh.jpg',
};

export default function LecturerLeaveApprovalsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LearningView />;
}
function DemoScreen() {
  const user = useAuthStore((s) => s.user);
  const classes = useMockDbStore((s) => s.classes);
  const leaveRequests = useMockDbStore((s) => s.leaveRequests);
  const updateLeaveStatus = useMockDbStore((s) => s.updateLeaveStatus);
  const showToast = useToastStore((s) => s.show);

  const [filter, setFilter] = useState<'pending' | 'processed'>('pending');

  const lecturerId = user?.role === 'lecturer' ? user.id : 'lec-1';
  const lecturerLeaveRequests = useMemo(() => {
    const classIds = new Set(
      classes.filter((c) => c.lecturerId === lecturerId).map((c) => c.id)
    );
    return leaveRequests.filter((lv) => classIds.has(lv.classId));
  }, [classes, leaveRequests, lecturerId]);

  const pendingList = useMemo(
    () => lecturerLeaveRequests.filter((lv) => lv.status === 'pending'),
    [lecturerLeaveRequests]
  );

  const processedList = useMemo(
    () => lecturerLeaveRequests.filter((lv) => lv.status !== 'pending'),
    [lecturerLeaveRequests]
  );

  const handleDecision = (lv: MockLeaveRequest, status: 'approved' | 'rejected') => {
    updateLeaveStatus(lv.id, status);
    showToast(
      status === 'approved'
        ? `Đã duyệt đơn xin nghỉ của ${lv.studentName}.`
        : `Đã từ chối đơn xin nghỉ của ${lv.studentName}.`,
      status === 'approved' ? 'success' : 'info'
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Đơn xin nghỉ</Text>
        <View className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] font-bold text-[#0f172a]">Đơn xin nghỉ của lớp</Text>
        <Text className="text-[14px] text-[#475569]">
          Các lớp đang phụ trách · Theo dõi và duyệt đơn xin nghỉ
        </Text>

        {/* 2 Filter Chips */}
        <View className="flex-row gap-2">
          <Pressable
            onPress={() => setFilter('pending')}
            className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
              filter === 'pending'
                ? 'bg-[#2563eb] border-[#2563eb]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <Text
              className={`text-[14px] font-medium ${
                filter === 'pending' ? 'text-white' : 'text-[#475569]'
              }`}
            >
              Chờ duyệt ({pendingList.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter('processed')}
            className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
              filter === 'processed'
                ? 'bg-[#2563eb] border-[#2563eb]'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <Text
              className={`text-[14px] font-medium ${
                filter === 'processed' ? 'text-white' : 'text-[#475569]'
              }`}
            >
              Đã xử lý ({processedList.length})
            </Text>
          </Pressable>
        </View>

        {/* Status Banner */}
        <View className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5">
          <Text className="text-[18px] text-[#0f172a]">↗</Text>
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
            {pendingList.length > 0
              ? `${pendingList.length} đơn xin nghỉ chờ duyệt`
              : 'Tất cả đơn xin nghỉ đã được xử lý'}
          </Text>
        </View>

        {/* Pending Section */}
        {filter === 'pending' && (
          <>
            <Text className="text-[19px] font-bold text-[#0f172a] mt-1">Chờ duyệt</Text>

            {pendingList.length === 0 ? (
              <View className="bg-white rounded-[20px] p-6 items-center gap-2.5">
                <View className="w-11 h-11 rounded-[12px] bg-[#dbeafe] items-center justify-center">
                  <CheckCheck size={22} color={NetHocColors.primary} />
                </View>
                <Text className="text-[17px] font-bold text-[#0f172a] text-center">
                  Không còn đơn chờ duyệt
                </Text>
                <Text className="text-[14px] text-[#475569] text-center">
                  Mọi đơn xin nghỉ mới của sinh viên sẽ xuất hiện tại đây.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {pendingList.map((lv, idx) => (
                  <View key={lv.id} className="bg-white rounded-[20px] p-4 gap-3">
                    <View className="flex-row items-center gap-3">
                      <View className="w-[40px] h-[40px] rounded-full bg-[#dbeafe] border border-[#e2e8f0] items-center justify-center">
                        <Text className="text-[14px] font-semibold text-[#0f172a]">
                          {getInitials(lv.studentName)}
                        </Text>
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text className="text-[17px] font-bold text-[#0f172a]">
                          {lv.studentName}
                        </Text>
                        <Text className="text-[12px] text-[#475569]">
                          {lv.className} · Xin nghỉ ngày {lv.sessionDate}
                        </Text>
                      </View>
                    </View>

                    <Text className="text-[14px] text-[#0f172a] leading-[20px]">{lv.reason}</Text>

                    <Pressable
                      onPress={() => showToast('Đang mở tệp minh chứng đính kèm…', 'info')}
                      className="bg-[#f1f5f9] h-[44px] rounded-[12px] px-3 flex-row items-center gap-2"
                    >
                      <Paperclip size={18} color={NetHocColors.textSecondary} />
                      <Text className="flex-1 text-[12px] text-[#2563eb]" numberOfLines={1}>
                        {ATTACHMENT_NAME_MAP[idx % 3] ?? 'Minh_chung_xin_nghi.pdf'}
                      </Text>
                    </Pressable>

                    <View className="flex-row gap-3">
                      <Pressable
                        onPress={() => handleDecision(lv, 'approved')}
                        className="flex-1 h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
                      >
                        <Text className="text-[14px] font-semibold text-white">Duyệt</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleDecision(lv, 'rejected')}
                        className="flex-1 h-[52px] rounded-[12px] bg-[#b91c1c] items-center justify-center"
                      >
                        <Text className="text-[14px] font-semibold text-white">Từ chối</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {/* Processed Section (shown below Pending or standalone when filter==='processed') */}
        <Text className="text-[19px] font-bold text-[#0f172a] mt-2">Đã xử lý</Text>

        {processedList.length === 0 ? (
          <View className="bg-white rounded-[20px] p-5 items-center">
            <Text className="text-[14px] text-[#475569]">Chưa có đơn xin nghỉ nào đã xử lý.</Text>
          </View>
        ) : (
          <View className="gap-3">
            {processedList.map((lv) => {
              const isApproved = lv.status === 'approved';
              return (
                <View key={lv.id} className="bg-white rounded-[20px] p-4 gap-2">
                  <Text className="text-[14px] font-semibold text-[#0f172a]">
                    {lv.studentName} · {lv.sessionDate}
                  </Text>
                  <Text
                    className={`text-[12px] ${isApproved ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}
                  >
                    {isApproved ? 'Đã duyệt · Nghỉ có phép' : 'Đã từ chối'}
                  </Text>
                  <Text className="text-[14px] text-[#475569]">Lý do: {lv.reason}</Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
