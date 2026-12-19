import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, Search } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { formatScoreVi, INITIAL_QUIZ_RESULTS } from '@/features/lecturer/phase7MockData';
import { releaseQuiz, useQuizResults } from '@/features/live/lecturer';
import { remote } from '@/features/live/useLive';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

const FIXTURE_DISTRIBUTION = [
  { label: '< 5', count: 4, color: '#ef4444' },
  { label: '5–6,9', count: 8, color: '#f59e0b' },
  { label: '7–8,9', count: 16, color: '#2563eb' },
  { label: '9–10', count: 12, color: '#15803d' },
];

/**
 * F080 — Kết quả bài kiểm tra (Chưa công bố · Chỉ giảng viên xem & Đã công bố · Sinh viên thấy kết quả)
 */
export default function QuizClassResultsScreen() {
  const { id, title } = useLocalSearchParams<{ id?: string; title?: string }>();
  const showToast = useToastStore((s) => s.show);

  const live = !APP_CONFIG.useMockApi;
  const { data: results } = useQuizResults(id);
  const [publishedLocal, setPublished] = useState(false);
  const published = publishedLocal || Boolean(live && results?.released);
  const source = useMemo(() => (live ? (results?.rows ?? []) : INITIAL_QUIZ_RESULTS), [live, results]);
  const scores = source.map((r) => r.score);
  const classSize = live ? (results?.classSize ?? 0) : 40;
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const DISTRIBUTION = live
    ? [
        { label: '< 5', count: scores.filter((v) => v < 5).length, color: '#ef4444' },
        { label: '5–6,9', count: scores.filter((v) => v >= 5 && v < 7).length, color: '#f59e0b' },
        { label: '7–8,9', count: scores.filter((v) => v >= 7 && v < 9).length, color: '#2563eb' },
        { label: '9–10', count: scores.filter((v) => v >= 9).length, color: '#15803d' },
      ]
    : FIXTURE_DISTRIBUTION;
  const maxBucket = Math.max(1, ...DISTRIBUTION.map((b) => b.count));
  const stats = live
    ? {
        meta: results?.meta ?? '',
        pill: results?.pill ?? '',
        avg: formatScoreVi(avg),
        max: scores.length ? formatScoreVi(Math.max(...scores)) : '—',
        min: scores.length ? formatScoreVi(Math.min(...scores)) : '—',
        submitted: `${scores.length}/${classSize} đã nộp · ${scores.length} đã chấm tự động`,
        passed: `${scores.filter((v) => v >= 5).length}/${scores.length} đạt từ 5 điểm · ${results?.questionCount ?? 0} câu`,
      }
    : {
        meta: 'Thiết kế UI/UX căn bản · Đóng 15/10, 22:00',
        pill: 'UI/UX · UX01 · 40 sinh viên',
        avg: '7,6',
        max: '10',
        min: '4',
        submitted: '40/40 đã nộp · 40 đã chấm tự động',
        passed: '36/40 đạt từ 5 điểm · Mỗi câu 0,5 điểm',
      };
  const [search, setSearch] = useState('');
  const [sortByScore, setSortByScore] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const quizTitle = title || 'Kiểm tra · Tư duy thiết kế';

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = source.filter(
      (r) => !q || r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)
    );
    return sortByScore ? [...list].sort((a, b) => b.score - a.score) : list;
  }, [search, sortByScore, source]);

  const handlePublish = () => {
    setPublished(true);
    showToast(`Đã công bố điểm & đáp án cho ${classSize} sinh viên`, 'success');
    if (id) remote(() => releaseQuiz(id), 'Không công bố được điểm.', () => setPublished(false));
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Kết quả cả lớp</Text>
        <Pressable
          onPress={() => setMenuOpen(true)}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 155, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-[26px] font-bold leading-[32px] tracking-[-0.5px] text-[#0f172a]">
            {quizTitle}
          </Text>
          <Text className="text-[13px] text-[#475569]">
            {stats.meta}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <View className="flex-row items-center gap-2 rounded-full bg-[#dbeafe] px-4 py-2">
            <Text className="text-[13px] font-semibold text-[#2563eb]">
              {stats.pill}
            </Text>
            <ChevronDown size={14} color={NetHocColors.primary} />
          </View>
        </View>

        {/* Publish Status Pill */}
        <View
          className={`self-start rounded-full px-3 py-1 ${
            published ? 'bg-[#dcfce7]' : 'bg-[#fef3c7]'
          }`}>
          <Text
            className={`text-[12px] font-bold ${
              published ? 'text-[#15803d]' : 'text-[#a45309]'
            }`}>
            {published ? 'Đã công bố' : 'Chưa công bố'}
          </Text>
        </View>

        {/* Class Average Soft-blue Hero Card */}
        <View className="gap-2.5 rounded-[20px] bg-[#dbeafe] p-5">
          <Text className="text-[12px] font-semibold tracking-wider text-[#475569]">
            ĐIỂM TRUNG BÌNH CẢ LỚP
          </Text>
          <View className="flex-row items-baseline gap-1.5">
            <Text className="text-[36px] font-bold leading-[42px] text-[#2563eb]">{stats.avg}</Text>
            <Text className="text-[18px] font-bold text-[#2563eb]">/ 10</Text>
          </View>
          <View className="flex-row items-center justify-between pt-1">
            <Text className="text-[14px] font-semibold text-[#0f172a]">Cao nhất {stats.max}</Text>
            <Text className="text-[14px] font-semibold text-[#0f172a]">Thấp nhất {stats.min}</Text>
          </View>
          <Text className="text-[12px] text-[#475569]">
            {stats.submitted}
          </Text>
        </View>

        {/* Visibility Banner */}
        <View
          className={`gap-1 rounded-[16px] p-4 ${published ? 'bg-[#dcfce7]' : 'bg-[#dbeafe]'}`}>
          <Text
            className={`text-[14px] font-bold ${
              published ? 'text-[#15803d]' : 'text-[#0f172a]'
            }`}>
            {published ? 'Điểm đã công bố cho sinh viên' : 'Điểm đã lưu, chưa hiển thị'}
          </Text>
          <Text className="text-[13px] leading-[19px] text-[#475569]">
            {published
              ? 'Sinh viên trong lớp đã có thể xem điểm số và đối chiếu đáp án chi tiết.'
              : 'Bạn có thể kiểm tra và điều chỉnh kết quả trước khi công bố. Sinh viên chưa thấy điểm hoặc đáp án.'}
          </Text>
        </View>

        {/* Score Distribution Bar Chart */}
        <View className="gap-3 rounded-[20px] bg-white p-4">
          <Text className="text-[16px] font-bold text-[#0f172a]">Phổ điểm · {scores.length} sinh viên</Text>
          <View className="h-[132px] flex-row items-end justify-around pt-4">
            {DISTRIBUTION.map((bucket) => {
              const barHeight = Math.max(18, Math.round((bucket.count / (live ? maxBucket : 16)) * 86));
              return (
                <View key={bucket.label} className="items-center gap-1.5">
                  <Text className="text-[12px] font-bold text-[#0f172a]">{bucket.count}</Text>
                  <View
                    className="w-[42px] rounded-t-[10px]"
                    style={{ height: barHeight, backgroundColor: bucket.color }}
                  />
                  <Text className="text-[12px] text-[#475569]">{bucket.label}</Text>
                </View>
              );
            })}
          </View>
          <Text className="text-[12px] text-[#475569]">
            {stats.passed}
          </Text>
        </View>

        {/* Student Scores List */}
        <View className="gap-3 rounded-[20px] bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[16px] font-bold text-[#0f172a]">Điểm từng sinh viên</Text>
            <Pressable onPress={() => setSortByScore((v) => !v)} hitSlop={8}>
              <Text className="text-[12px] font-semibold text-[#2563eb]">
                {sortByScore ? 'Điểm cao → thấp' : 'Tên A → Z'}
              </Text>
            </Pressable>
          </View>

          <View className="h-[42px] flex-row items-center gap-2 rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3">
            <Search size={16} color="#94a3b8" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Tìm sinh viên…"
              placeholderTextColor="#94a3b8"
              className="flex-1 text-[13px] text-[#0f172a]"
            />
          </View>

          {rows.map((stu, idx) => (
            <Pressable
              key={stu.id}
              onPress={() =>
                router.push({
                  pathname: ROUTES.LECTURER_REPORTS.STUDENT,
                  params: live && 'studentId' in stu ? { id: String(stu.studentId), classId: results?.classId ?? '' } : { id: 'stu-1', classId: 'cls-ux01' },
                })
              }
              className={`flex-row items-center gap-3 py-2.5 ${
                idx < rows.length - 1 ? 'border-b border-[#f1f5f9]' : ''
              }`}>
              <View className="h-[38px] w-[38px] items-center justify-center rounded-full bg-[#dbeafe]">
                <Text className="text-[12px] font-bold text-[#2563eb]">{stu.initials}</Text>
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[14px] font-bold text-[#0f172a]">{stu.name}</Text>
                <Text className="text-[12px] text-[#475569]">
                  {stu.code} · Đúng {stu.correct}/{stu.total} câu
                </Text>
              </View>
              <Text
                className={`text-[14px] font-bold ${
                  stu.score < 5 ? 'text-[#b91c1c]' : 'text-[#2563eb]'
                }`}>
                {formatScoreVi(stu.score)} ›
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Fixed Bottom CTAs */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
        {published ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.QUESTION_ANALYSIS,
                params: { id: id || 'lasg-3', title: quizTitle },
              })
            }
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Xem phân tích câu hỏi</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              onPress={handlePublish}
              className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
              <Text className="text-[14px] font-semibold text-white">
                Công bố điểm cho {classSize} sinh viên
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: ROUTES.LECTURER_ASSIGNMENTS.QUESTION_ANALYSIS,
                  params: { id: id || 'lasg-3', title: quizTitle },
                })
              }
              className="h-[48px] items-center justify-center rounded-full border border-[#2563eb] bg-white">
              <Text className="text-[14px] font-semibold text-[#2563eb]">
                Xem phân tích câu hỏi
              </Text>
            </Pressable>
          </>
        )}
      </View>

      <BottomSheet
        visible={menuOpen}
        title="Điều hướng kết quả"
        onClose={() => setMenuOpen(false)}>
        <View className="gap-2 pb-2">
          <Pressable
            onPress={() => {
              setMenuOpen(false);
              router.push({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.QUESTION_ANALYSIS,
                params: { id: id || 'lasg-3', title: quizTitle },
              });
            }}
            className="rounded-[12px] bg-[#f8fafc] p-3.5">
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              Phân tích câu hỏi (F081)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMenuOpen(false);
              router.push({
                pathname: ROUTES.LECTURER_ASSIGNMENTS.GRADEBOOK,
                params: { id: 'cls-ux01' },
              });
            }}
            className="rounded-[12px] bg-[#f8fafc] p-3.5">
            <Text className="text-[14px] font-semibold text-[#0f172a]">Sổ điểm lớp (F082)</Text>
          </Pressable>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
