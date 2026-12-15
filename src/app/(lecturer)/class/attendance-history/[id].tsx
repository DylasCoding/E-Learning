import { LearningView } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { INITIAL_ATTENDANCE_HISTORY } from '@/features/lecturer/mockData';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const MONTHS: { key: '10' | '9' | '8'; label: string }[] = [
  { key: '10', label: 'Tháng 10' },
  { key: '9', label: 'Tháng 9' },
  { key: '8', label: 'Tháng 8' },
];

export default function LecturerAttendanceHistoryScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LearningView />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const [month, setMonth] = useState<'10' | '9' | '8'>('10');

  const cls = useMemo(
    () => classes.find((c) => c.id === id) ?? classes[0],
    [classes, id]
  );

  const sessions = useMemo(
    () => INITIAL_ATTENDANCE_HISTORY.filter((s) => s.month === month),
    [month]
  );

  const stats = useMemo(() => {
    const present = sessions.reduce((acc, s) => acc + s.present, 0);
    const total = sessions.reduce((acc, s) => acc + s.total, 0);
    const absent = sessions.reduce((acc, s) => acc + s.absent, 0);
    const late = sessions.reduce((acc, s) => acc + s.late, 0);
    const excused = sessions.reduce((acc, s) => acc + s.excused, 0);
    const pct = total > 0 ? (present / total) * 100 : 0;
    return { present, total, absent, late, excused, pct };
  }, [sessions]);

  if (!cls) return null;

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
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          Lịch sử điểm danh
        </Text>
        <View className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] font-bold text-[#0f172a]">Chuyên cần của lớp</Text>
        <Text className="text-[14px] text-[#475569]">
          {cls.code} – {cls.name} · Năm học 2026–2027
        </Text>

        {/* Month Filter Chips */}
        <View className="flex-row gap-2">
          {MONTHS.map((m) => {
            const active = month === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMonth(m.key)}
                className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
                  active ? 'bg-[#2563eb] border-[#2563eb]' : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text
                  className={`text-[14px] font-medium ${
                    active ? 'text-white' : 'text-[#475569]'
                  }`}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Monthly Attendance Summary Card */}
        <View className="bg-white rounded-[20px] p-[18px] gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] text-[#475569]">TỶ LỆ CÓ MẶT</Text>
            <Text className="text-[12px] text-[#2563eb]">
              {stats.present}/{stats.total} lượt
            </Text>
          </View>

          <Text className="text-[24px] font-bold text-[#0f172a]">
            {stats.pct.toFixed(2).replace('.', ',')}%
          </Text>

          <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
            <View
              className="h-full rounded-full bg-[#2563eb]"
              style={{ width: `${Math.min(100, stats.pct)}%` }}
            />
          </View>

          <Text className="text-[12px] text-[#475569]">
            {sessions.length} buổi học · {stats.absent} vắng · {stats.late} trễ · {stats.excused}{' '}
            có phép
          </Text>
        </View>

        {/* Section Title */}
        <Text className="text-[19px] font-bold text-[#0f172a] mt-1">Các buổi đã điểm danh</Text>

        {/* Session Cards */}
        {sessions.map((item) => (
          <Pressable
            key={item.id}
            onPress={() =>
              router.push({ pathname: ROUTES.LECTURER_CLASS.ATTENDANCE, params: { id: cls.id } })
            }
            className="bg-white rounded-[20px] p-4 gap-3"
          >
            <View className="flex-row items-center gap-5 min-h-[56px]">
              <Text className="text-[24px] font-medium text-[#475569]">{item.orderLabel}</Text>
              <View className="flex-1 gap-1">
                <Text className="text-[14px] font-semibold text-[#0f172a]">{item.dateLabel}</Text>
                <Text className="text-[12px] text-[#2563eb]">{item.slotLabel}</Text>
              </View>
              <View className="w-[44px] h-[44px] rounded-full bg-[#2563eb] items-center justify-center">
                <ChevronRight size={22} color="#ffffff" />
              </View>
            </View>
            <Text className="text-[12px] text-[#475569]">
              Có mặt {item.present} · Vắng {item.absent} · Trễ {item.late} · Phép {item.excused}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
