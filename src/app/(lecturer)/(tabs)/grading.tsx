import { useClasses } from '@/features/classes/services';
import { Result, go } from '@/components/layout/Resource';
import { Button, SkeletonCard } from '@/components/ui';
import { useResource } from '@/services/api/resources';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CheckCircle2, ChevronDown } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { INITIAL_TRACKING_SUBMISSIONS } from '@/features/lecturer/phase7MockData';
import { useDevScenarioStore, useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const CLASS_FILTERS = ['Tất cả lớp', 'UX01', 'FG01'] as const;
const SORT_FILTERS = ['Hạn sớm nhất', 'Mới nộp nhất'] as const;

/**
 * F077 — Hàng đợi chấm bài (Tab 3 Giảng viên: 20 bài chờ chấm & Trạng thái rỗng sau khi chấm hết)
 */
export default function LecturerGradingQueueTab() {
  const demo = APP_CONFIG.useMockApi;
  const scenario = useDevScenarioStore((s) => s.scenario);
  const showToast = useToastStore((s) => s.show);
  const [classFilter, setClassFilter] = useState('Tất cả lớp');
  const [sortBy, setSortBy] = useState<(typeof SORT_FILTERS)[number]>('Hạn sớm nhất');
  const [simulateEmpty, setSimulateEmpty] = useState(false);
  const [sheetOpen, setSheetOpen] = useState<'class' | 'sort' | 'menu' | null>(null);
  const [skip, setSkip] = useState(0);
  const classes = useClasses('', 0, false, !demo);
  const options = demo ? CLASS_FILTERS.map((name) => ({ id: name, name })) : [
    { id: 'Tất cả lớp', name: 'Tất cả lớp' }, ...(classes.data ?? []),
  ];
  const params = new URLSearchParams({
    sort: sortBy === 'Hạn sớm nhất' ? 'deadline' : 'submitted',
    skip: String(skip),
  });
  if (classFilter !== 'Tất cả lớp') params.set('classId', classFilter);
  const query = useResource<{ total: number; rows: {
    id: string; createdAt: string; late: boolean;
    student: { fullName: string; studentCode?: string };
    work: { id: string; title: string; dueAt: string; class: { id: string; name: string } };
  }[] }>('/grading-queue?' + params, !demo, 15000);
  const demoItems = useMemo(() => {
    if (scenario === 'empty' || simulateEmpty) return [];
    return INITIAL_TRACKING_SUBMISSIONS.filter((item) => {
      const needsGrade = item.status === 'submitted' || item.status === 'late';
      return needsGrade && (classFilter === 'Tất cả lớp' || item.classCode === classFilter);
    });
  }, [scenario, simulateEmpty, classFilter]);
  const uxQueue = demoItems.filter((i) => i.classCode === 'UX01');
  const fgQueue = demoItems.filter((i) => i.classCode === 'FG01');
  const pending = query.data?.rows ?? [];
  const groups = new Map<string, typeof pending>();
  for (const item of pending) {
    const group = groups.get(item.work.id) ?? [];
    group.push(item);
    groups.set(item.work.id, group);
  }
  const isEmpty = demo ? !demoItems.length : !!query.data && query.data.total === 0;
  const totalCountDisplay = demo ? isEmpty ? 0 : classFilter === 'UX01' ? 12 : classFilter === 'FG01' ? 8 : 20
    : query.data?.total ?? 0;
  const open = (item: (typeof pending)[number]) =>
    go(ROUTES.LECTURER_ASSIGNMENTS.GRADE_ESSAY, item.work.id, { submissionId: item.id });
  const timestamp = (value: string) => new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.push(ROUTES.LECTURER_TABS.HOME)}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Chấm bài</Text>
        <Pressable
          disabled={!demo}
          onPress={() => setSheetOpen('menu')}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}>
        {/* Title & Subtitle */}
        <View className="gap-1 px-5 pt-2">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            {isEmpty ? 'Đã chấm xong hết!' : 'Ưu tiên bài gần hạn.'}
          </Text>
          <Text className="text-[13px] text-[#475569]">
            {demo ? 'Tất cả lớp học phần · Cập nhật 16/10, 09:41' : options.find((c) => c.id === classFilter)?.name}
          </Text>
        </View>

        {/* 2 Underline Tabs: Bài đã giao -> F069 | Chấm bài · 20 */}
        <View className="mt-4 flex-row border-b border-[#e2e8f0] px-5">
          <Pressable
            onPress={() => router.push(ROUTES.LECTURER_ASSIGNMENTS.LIST)}
            className="h-[44px] flex-1 items-center justify-center">
            <Text className="text-[14px] text-[#475569]">Bài đã giao</Text>
          </Pressable>
          <View className="relative h-[44px] flex-1 items-center justify-center">
            <Text className="text-[14px] font-semibold text-[#2563eb]">
              Chấm bài · {totalCountDisplay}
            </Text>
            <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
          </View>
        </View>

        {/* Filter Chips */}
        <View className="flex-row gap-2 px-5 pt-4">
          <Pressable
            onPress={() => setSheetOpen('class')}
            className="h-[36px] flex-row items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-3.5">
            <Text className="text-[13px] font-medium text-[#475569]">{options.find((c) => c.id === classFilter)?.name ?? 'Tất cả lớp'}</Text>
            <ChevronDown size={14} color="#64748b" />
          </Pressable>

          <Pressable
            onPress={() => setSheetOpen('sort')}
            className="h-[36px] flex-row items-center gap-1.5 rounded-full bg-[#dbeafe] px-3.5">
            <Text className="text-[13px] font-semibold text-[#2563eb]">{sortBy}</Text>
            <ChevronDown size={14} color={NetHocColors.primary} />
          </Pressable>
        </View>

        <View className="gap-4 px-5 pt-4">
          {!demo && query.error ? <Result query={query}>{() => null}</Result> : !demo && query.isLoading ? <SkeletonCard /> : isEmpty ? (
            /* F077 Empty State matching Figma 759:20552 */
            <View className="mt-4 items-center gap-3 rounded-[20px] bg-white p-6">
              <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-[#dcfce7]">
                <CheckCircle2 size={28} color="#15803d" />
              </View>
              <Text className="text-center text-[18px] font-bold text-[#0f172a]">
                Không còn bài chờ chấm
              </Text>
              <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
                Tất cả bài nộp đã được lưu điểm. Bạn có thể gửi nhận xét và trả bài cho sinh viên
                ngay bây giờ.
              </Text>
            </View>
          ) : (
            <>
              {/* Soft-blue Summary Banner */}
              <View className="gap-1 rounded-[18px] bg-[#dbeafe] p-4">
                <Text className="text-[15px] font-bold text-[#0f172a]">
                  {totalCountDisplay} bài đang chờ bạn
                </Text>
                <Text className="text-[13px] leading-[19px] text-[#475569]">
                  {demo ? '12 bài UI/UX · UX01 và 8 bài Figma · FG01. ' : ''}Điểm chỉ lưu nội bộ cho tới khi bạn trả bài.
                </Text>
              </View>

              {!demo && [...groups].map(([id, items]) => (
                <View key={id} className="gap-3 rounded-[20px] bg-white p-4">
                  <View className="self-start rounded-full bg-[#fef3c7] px-3 py-1">
                    <Text className="text-[12px] font-bold text-[#a45309]">Hạn {timestamp(items[0].work.dueAt)}</Text>
                  </View>
                  <View className="gap-0.5">
                    <Text className="text-[17px] font-bold text-[#0f172a]">{items[0].work.title}</Text>
                    <Text className="text-[13px] text-[#475569]">{items[0].work.class.name}</Text>
                  </View>
                  {items.map((item) => (
                    <Pressable key={item.id} accessibilityRole="button" onPress={() => open(item)}
                      className="flex-row items-center gap-3 border-b border-[#f1f5f9] py-2.5">
                      <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dbeafe]">
                        <Text className="text-[13px] font-bold text-[#2563eb]">
                          {item.student.fullName.trim().split(/\s+/).slice(-2).map((n) => n[0]).join('').toUpperCase()}
                        </Text>
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text className="text-[14px] font-bold text-[#0f172a]">{item.student.fullName}</Text>
                        <Text className="text-[12px] text-[#475569]">{[item.student.studentCode, timestamp(item.createdAt)].filter(Boolean).join(' · ')}</Text>
                      </View>
                      <Text className={item.late ? 'font-bold text-[#a45309]' : 'font-bold text-[#2563eb]'}>Chấm ›</Text>
                    </Pressable>
                  ))}
                </View>
              ))}
              {!demo && skip > 0 && <Button label="Trang trước" variant="ghost" onPress={() => setSkip(skip - 50)} />}
              {!demo && skip + pending.length < totalCountDisplay && <Button label="Trang sau" variant="ghost" onPress={() => setSkip(skip + 50)} />}
              {/* Group 1: UX01 */}
              {demo && uxQueue.length > 0 ? (
                <View className="gap-3 rounded-[20px] bg-white p-4">
                  <View className="self-start rounded-full bg-[#fef3c7] px-3 py-1">
                    <Text className="text-[12px] font-bold text-[#a45309]">
                      12 chờ chấm · Hạn 14/10
                    </Text>
                  </View>

                  <View className="gap-0.5">
                    <Text className="text-[17px] font-bold text-[#0f172a]">
                      Phác thảo chân dung người dùng
                    </Text>
                    <Text className="text-[13px] text-[#475569]">
                      Thiết kế UI/UX căn bản · UX01
                    </Text>
                  </View>

                  {uxQueue.map((item, idx) => (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        router.push({
                          pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADE_ESSAY,
                          params: { id: item.id },
                        })
                      }
                      className={`flex-row items-center gap-3 py-2.5 ${
                        idx < uxQueue.length - 1 ? 'border-b border-[#f1f5f9]' : ''
                      }`}>
                      <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dbeafe]">
                        <Text className="text-[13px] font-bold text-[#2563eb]">
                          {item.initials}
                        </Text>
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text className="text-[14px] font-bold text-[#0f172a]">
                          {item.studentName}
                        </Text>
                        <Text className="text-[12px] text-[#475569]">
                          {item.studentCode} · {item.submittedAt}
                        </Text>
                      </View>
                      <Text
                        className={`text-[13px] font-bold ${
                          item.status === 'late' ? 'text-[#a45309]' : 'text-[#2563eb]'
                        }`}>
                        Chấm ›
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {/* Group 2: FG01 */}
              {demo && fgQueue.length > 0 ? (
                <View className="gap-3 rounded-[20px] bg-white p-4">
                  <View className="self-start rounded-full bg-[#dbeafe] px-3 py-1">
                    <Text className="text-[12px] font-bold text-[#2563eb]">
                      8 chờ chấm · Hạn 18/10
                    </Text>
                  </View>

                  <View className="gap-0.5">
                    <Text className="text-[17px] font-bold text-[#0f172a]">
                      Auto layout cơ bản
                    </Text>
                    <Text className="text-[13px] text-[#475569]">Figma từ con số 0 · FG01</Text>
                  </View>

                  {fgQueue.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        router.push({
                          pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADE_ESSAY,
                          params: { id: item.id },
                        })
                      }
                      className="flex-row items-center gap-3 py-2">
                      <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dbeafe]">
                        <Text className="text-[13px] font-bold text-[#2563eb]">
                          {item.initials}
                        </Text>
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text className="text-[14px] font-bold text-[#0f172a]">
                          {item.studentName}
                        </Text>
                        <Text className="text-[12px] text-[#475569]">
                          {item.studentCode} · {item.submittedAt}
                        </Text>
                      </View>
                      <Text className="text-[13px] font-bold text-[#2563eb]">Chấm ›</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      {/* Fixed Bottom Primary Pill CTA */}
      <View className="bg-[#f8fafc] px-5 pb-4 pt-2">
        {isEmpty ? (
          <Pressable
            onPress={() => router.push(ROUTES.LECTURER_ASSIGNMENTS.RETURN_SUBMISSIONS)}
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">
              Nhận xét & trả bài đã chấm
            </Text>
          </Pressable>
        ) : (
          <Pressable
            disabled={!demo && !pending[0]}
            onPress={() => {
              if (!demo) {
                if (pending[0]) open(pending[0]);
                return;
              }
              router.push({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADE_ESSAY,
                params: { id: demoItems[0]?.id ?? 'sub-ma' },
              });
            }}
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">
              Bắt đầu chấm · {totalCountDisplay} bài
            </Text>
          </Pressable>
        )}
      </View>

      <BottomSheet
        visible={sheetOpen !== null}
        scrollable
        title={
          sheetOpen === 'class'
            ? 'Lọc theo lớp'
            : sheetOpen === 'sort'
              ? 'Sắp xếp hàng đợi'
              : 'Tùy chọn chấm bài'
        }
        onClose={() => setSheetOpen(null)}>
        <View className="gap-2 pb-2">
          {sheetOpen === 'class' &&
            options.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => {
                  setSkip(0);
                  setClassFilter(c.id);
                  setSheetOpen(null);
                }}
                className={`rounded-[12px] border p-3.5 ${
                  classFilter === c.id ? 'border-[#2563eb] bg-[#dbeafe]' : 'border-[#e2e8f0] bg-white'
                }`}>
                <Text className="text-[14px] font-semibold text-[#0f172a]">{c.name}</Text>
              </Pressable>
            ))}

          {sheetOpen === 'sort' &&
            SORT_FILTERS.map((s) => (
              <Pressable
                key={s}
                onPress={() => {
                  setSkip(0);
                  setSortBy(s);
                  setSheetOpen(null);
                }}
                className={`rounded-[12px] border p-3.5 ${
                  sortBy === s ? 'border-[#2563eb] bg-[#dbeafe]' : 'border-[#e2e8f0] bg-white'
                }`}>
                <Text className="text-[14px] font-semibold text-[#0f172a]">{s}</Text>
              </Pressable>
            ))}

          {demo && sheetOpen === 'menu' && (
            <>
              <Pressable
                onPress={() => {
                  setSheetOpen(null);
                  router.push(ROUTES.LECTURER_ASSIGNMENTS.RETURN_SUBMISSIONS);
                }}
                className="rounded-[12px] bg-[#f8fafc] p-3.5">
                <Text className="text-[14px] font-semibold text-[#0f172a]">
                  Nhận xét & trả bài đã chấm (F079)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setSheetOpen(null);
                  router.push({
                    pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADEBOOK,
                    params: { id: 'cls-ux01' },
                  });
                }}
                className="rounded-[12px] bg-[#f8fafc] p-3.5">
                <Text className="text-[14px] font-semibold text-[#0f172a]">
                  Mở sổ điểm lớp (F082)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setSheetOpen(null);
                  setSimulateEmpty((v) => !v);
                  showToast(
                    !simulateEmpty
                      ? 'Đang xem trạng thái sau khi chấm hết (F077)'
                      : 'Đã khôi phục hàng đợi 20 bài chờ chấm',
                    'info'
                  );
                }}
                className="rounded-[12px] bg-[#f8fafc] p-3.5">
                <Text className="text-[14px] font-semibold text-[#2563eb]">
                  {simulateEmpty ? 'Khôi phục 20 bài chờ chấm' : 'Xem trạng thái đã chấm hết'}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
