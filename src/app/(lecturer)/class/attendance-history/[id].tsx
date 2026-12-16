import { useClass, courseTitle } from '@/features/classes/services';
import { LecturerClassTabs } from '@/features/classes/components/LecturerClassTabs';
import { useResource } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { ScreenContainer } from '@/components/layout/ScreenContainer';

import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { INITIAL_ATTENDANCE_HISTORY } from '@/features/lecturer/mockData';

const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const MONTHS: { key: '10' | '9' | '8'; label: string }[] = [
  { key: '10', label: 'Tháng 10' },
  { key: '9', label: 'Tháng 9' },
  { key: '8', label: 'Tháng 8' },
];


type Row = { id: string; present: number; absent: number; late: number; excused: number; startsAt: string; endsAt: string };
const time = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
function shift(month: string, delta: number) {
  const date = new Date(month + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

export default function LecturerAttendanceHistoryScreen() {
  const { id, month: initial } = useLocalSearchParams<{ id: string; month?: string }>();
  const demo = APP_CONFIG.useMockApi;
  const [current] = useState(() => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7));
  const [month, setMonth] = useState(demo ? '10' : initial && /^20\d\d-(0[1-9]|1[0-2])$/.test(initial) ? initial : current);
  const course = useClass(demo ? '' : id);
  const history = useResource<Row[]>('/classes/' + id + '/attendance-history?month=' + month, !demo && !!id);
  const classes = useMockDbStore((s) => s.classes);
  const mock = classes.find(c => c.id === id) ?? classes[0];
  const cls = course.data;
  const subtitle = demo ? mock.code + ' – ' + mock.name + ' · Năm học 2026–2027' :
    cls && [courseTitle(cls), cls.semester && (/^\d{4}/.test(cls.semester) ? 'Năm học ' : '') + cls.semester].filter(Boolean).join(' · ');
  const refresh = () => { if (!demo) { void history.refetch(); void course.refetch(); } };
  const sessions = useMemo(() => demo ? INITIAL_ATTENDANCE_HISTORY.filter(s => s.month === month) :
    (history.data ?? []).map((row, index) => {
      const dt = new Date(Date.parse(row.startsAt) + 7 * 3600000);
      const weekday = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][dt.getUTCDay()];
      return {
        ...row, orderLabel: String(index + 1).padStart(2, '0'),
        total: row.present + row.absent + row.excused + row.late,
        dateLabel: dt.toISOString().slice(5, 10).split('-').reverse().join('/') + ' · ' + weekday,
        slotLabel: time(row.startsAt) + '–' + time(row.endsAt) + ' · Đã lưu',
      };
    }), [history.data, month, demo]);
  const start = demo || month >= current ? month : shift(month, 1);
  const months = demo ? MONTHS : [0, -1, -2].map(n => shift(start, n)).filter(key => key >= '2000-01').map(key => ({
    key, label: 'Tháng ' + Number(key.slice(5)) + (key.slice(0,4) === current.slice(0,4) ? '' : '/' + key.slice(2,4)),
  }));
  const stats = useMemo(() => {
    const present = sessions.reduce((acc, s) => acc + s.present, 0);
    const total = sessions.reduce((acc, s) => acc + s.total, 0);
    const absent = sessions.reduce((acc, s) => acc + s.absent, 0);
    const late = sessions.reduce((acc, s) => acc + s.late, 0);
    const excused = sessions.reduce((acc, s) => acc + s.excused, 0);
    const pct = total > 0 ? (present / total) * 100 : 0;
    return { present, total, absent, late, excused, pct };
  }, [sessions]);



  return (
    <ScreenContainer className="bg-white">
      {/* Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          accessibilityLabel="Quay lại" accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace(ROUTES.LECTURER_TABS.CLASSES)}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          Lịch sử điểm danh
        </Text>
        <Pressable accessibilityLabel="Làm mới" accessibilityRole="button" onPress={refresh} className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] leading-[34px] font-bold text-[#0f172a]">Chuyên cần của lớp</Text>
        <Text className="font-sans text-[14px] leading-[20px] text-[#475569]">
          {subtitle}
        </Text>

        {/* Month Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', height: 44, gap: 8 }}>
          {months.map((m) => {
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
        </ScrollView>

        {!demo && (!cls || course.error) ? <Result query={course}>{() => null}</Result> :
          !demo && (!sessions.length || history.error) ? <Result query={history} empty="Chưa điểm danh trong tháng này.">{() => null}</Result> : <>
        {/* Monthly Attendance Summary Card */}
        <View className="bg-white rounded-[20px] p-[18px] gap-3 min-h-[146px]">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">TỶ LỆ CÓ MẶT</Text>
            <Text className="font-sans text-[12px] leading-[17px] text-[#2563eb]">
              {stats.present}/{stats.total} lượt
            </Text>
          </View>

          <Text className="text-[24px] leading-[34px] font-bold text-[#0f172a]">
            {stats.pct.toFixed(2).replace('.', ',')}%
          </Text>

          <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
            <View
              className="h-full rounded-full bg-[#2563eb]"
              style={{ width: `${Math.min(100, stats.pct)}%` }}
            />
          </View>

          <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
            {sessions.length} buổi học · {stats.absent} vắng · {stats.late} trễ · {stats.excused}{' '}
            có phép
          </Text>
        </View>

        {/* Section Title */}
        <Text className="text-[19px] leading-[23px] font-bold text-[#0f172a]">Các buổi đã điểm danh</Text>

        {/* Session Cards */}
        {sessions.map((item) => (
          <Pressable
            key={item.id}
            onPress={() =>
              router.push({ pathname: ROUTES.LECTURER_CLASS.ATTENDANCE, params: { id, meetingId: item.id } })
            }
            className="bg-white rounded-[20px] p-4 justify-center gap-3 min-h-[133px]"
          >
            <View className="flex-row items-center gap-5 min-h-[72px]">
              <Text className="text-[24px] leading-[34px] font-medium text-[#475569]">{item.orderLabel}</Text>
              <View className="flex-1 gap-1">
                <Text className="text-[14px] leading-[20px] font-semibold text-[#0f172a]">{item.dateLabel}</Text>
                <Text className="font-sans text-[12px] leading-[17px] text-[#2563eb]">{item.slotLabel}</Text>
              </View>
              <View className="w-[44px] h-[44px] rounded-full bg-[#2563eb] items-center justify-center">
                <ChevronRight size={22} color="#ffffff" />
              </View>
            </View>
            <Text className="font-sans text-[12px] leading-[17px] text-[#475569]">
              Có mặt {item.present} · Vắng {item.absent} · Trễ {item.late} · Phép {item.excused}
            </Text>
          </Pressable>
        ))}
        </>}
      </ScrollView>
      <LecturerClassTabs />
    </ScreenContainer>
  );
}
