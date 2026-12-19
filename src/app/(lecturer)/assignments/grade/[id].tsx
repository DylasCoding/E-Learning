import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Eraser,
  Highlighter,
  MessageSquareText,
  Minus,
  Pencil,
  Plus,
  Undo2,
  User,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { formatScoreVi } from '@/features/lecturer/phase7MockData';
import { gradeSubmission, useAssignmentDetail, useGradingQueue } from '@/features/live/lecturer';
import { remote } from '@/features/live/useLive';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

type ViewerTab = 'pdf' | 'image' | 'text';
type ToolKey = 'pen' | 'highlight' | 'note' | 'eraser' | 'undo';

interface RubricCriterion {
  id: string;
  label: string;
  score: number;
  max: number;
  comment: string;
}

const INITIAL_RUBRIC: RubricCriterion[] = [
  {
    id: 'rb-1',
    label: 'Nghiên cứu người dùng',
    score: 3,
    max: 4,
    comment: 'Có 3 phỏng vấn; thiếu một minh chứng.',
  },
  {
    id: 'rb-2',
    label: 'Phân tích nhu cầu',
    score: 3,
    max: 3,
    comment: 'Nhu cầu rõ, gắn với bối cảnh.',
  },
  {
    id: 'rb-3',
    label: 'Trình bày persona',
    score: 2,
    max: 3,
    comment: 'Bố cục tốt; cần bổ sung nguồn dữ liệu.',
  },
];

/**
 * F078 — Chấm bài tự luận (Đang chấm · Điểm chưa lưu & Đã chấm · Đã lưu, chưa trả)
 */
export default function GradeEssaySubmissionScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const gradeAssignment = useMockDbStore((s) => s.gradeAssignment);
  const showToast = useToastStore((s) => s.show);

  const live = !APP_CONFIG.useMockApi;
  const { data: queue } = useGradingQueue();
  const gradableList = useMemo(() => queue.filter((s) => s.status !== 'missing'), [queue]);
  const initialIdx = Math.max(
    0,
    gradableList.findIndex((s) => s.id === id)
  );

  const [studentIdx, setStudentIdx] = useState(initialIdx);
  const [viewerTab, setViewerTab] = useState<ViewerTab>('pdf');
  const [activeTool, setActiveTool] = useState<ToolKey>('pen');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [gradingMode, setGradingMode] = useState<'rubric' | 'direct'>('rubric');
  const [rubric, setRubric] = useState<RubricCriterion[]>(INITIAL_RUBRIC);
  const [directScore, setDirectScore] = useState('8,0');
  const [savedState, setSavedState] = useState(false);

  const current = gradableList[studentIdx] ?? gradableList[0];
  const { data: detail } = useAssignmentDetail(live ? current?.assignmentId : undefined);
  const submission = detail?.submissions.find((s) => s.id === current?.id);

  const rubricTotal = useMemo(
    () => rubric.reduce((sum, r) => sum + r.score, 0),
    [rubric]
  );

  const computedScore =
    gradingMode === 'rubric'
      ? rubricTotal
      : Math.min(10, Math.max(0, Number(directScore.replace(',', '.')) || 0));

  const adjustCriterion = (critId: string, delta: number) => {
    setRubric((prev) =>
      prev.map((c) =>
        c.id === critId
          ? { ...c, score: Math.min(c.max, Math.max(0, Number((c.score + delta).toFixed(1)))) }
          : c
      )
    );
    setSavedState(false);
  };

  const handleSaveScore = () => {
    if (!current) return;
    gradeAssignment('asg-1', computedScore, 'Đã chấm và lưu điểm nội bộ', 'graded');
    const feedback =
      gradingMode === 'rubric'
        ? rubric.map((r) => `${r.label}: ${formatScoreVi(r.score)}/${r.max}. ${r.comment}`).join('\n')
        : 'Đã chấm điểm.';
    remote(() => gradeSubmission(current.id, computedScore, feedback, current.assignmentId), 'Không lưu được điểm.');
    setSavedState(true);
    showToast(`Đã lưu điểm ${formatScoreVi(computedScore)}/10 cho ${current.studentName}`, 'success');
  };

  const handleNavigateStudent = (dir: -1 | 1) => {
    const nextIdx = (studentIdx + dir + gradableList.length) % gradableList.length;
    setStudentIdx(nextIdx);
    setSavedState(false);
    setPage(1);
  };

  if (!current) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-4 bg-[#f8fafc] px-6" edges={['top']}>
        <Text className="text-center text-[15px] text-[#475569]">Không còn bài nào chờ chấm.</Text>
        <Pressable onPress={() => router.back()} className="rounded-full bg-[#2563eb] px-5 py-3">
          <Text className="text-[14px] font-semibold text-white">Quay lại</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Chấm bài tự luận</Text>
        <Pressable
          onPress={() => router.push(ROUTES.LECTURER_ASSIGNMENTS.RETURN_SUBMISSIONS)}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 165, gap: 14 }}
        showsVerticalScrollIndicator={false}>
        {/* Student Identity + Progress Badge */}
        <View className="gap-1">
          <Text className="text-[24px] font-bold tracking-[-0.5px] text-[#0f172a]">
            {current.studentName}
          </Text>
          <Text className="text-[12px] text-[#475569]">
            {current.studentCode} · {current.classCode} · {current.assignmentTitle}
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <View
            className={`rounded-full px-3 py-1 ${savedState ? 'bg-[#dcfce7]' : 'bg-[#fef3c7]'}`}>
            <Text
              className={`text-[12px] font-bold ${
                savedState ? 'text-[#15803d]' : 'text-[#a45309]'
              }`}>
              {savedState
                ? `Đã lưu · Chưa trả · ${studentIdx + 1}/${gradableList.length}`
                : `Đang chấm · ${studentIdx + 1}/${gradableList.length}`}
            </Text>
          </View>
          <Text className="text-[12px] text-[#475569]">
            {live
              ? `${current.submittedAt} · ${current.status === 'late' ? 'Muộn' : 'Đúng hạn'}`
              : current.status === 'late'
                ? '15/10 · 08:30 · Muộn'
                : '14/10 · 21:15 · Đúng hạn'}
          </Text>
        </View>

        {live && submission ? (
          <View className="gap-2 rounded-[16px] border border-[#e2e8f0] bg-white p-4">
            <Text className="text-[13px] font-bold text-[#0f172a]">Nội dung bài nộp</Text>
            <Text className="text-[14px] leading-[20px] text-[#334155]">{submission.content}</Text>
            {submission.link ? (
              <Text className="text-[13px] text-[#2563eb]" numberOfLines={1}>
                {submission.link}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* 3 Submission Format Tabs */}
        <View className="flex-row border-b border-[#e2e8f0]">
          {(
            [
              { key: 'pdf', label: 'PDF · 2 trang' },
              { key: 'image', label: 'Ảnh' },
              { key: 'text', label: 'Văn bản' },
            ] as const
          ).map((t) => {
            const active = viewerTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setViewerTab(t.key)}
                className="relative h-[42px] flex-1 items-center justify-center">
                <Text
                  className={`text-[13px] ${
                    active ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
                  }`}>
                  {t.label}
                </Text>
                {active ? (
                  <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* File meta line */}
        <View className="flex-row items-center justify-between">
          <Text className="text-[12px] text-[#475569]">
            {live
              ? submission?.files?.length
                ? `${submission.files.length} tệp đính kèm`
                : 'Bài nộp dạng văn bản, không có tệp'
              : `${current.fileName || 'MinhAnh_Persona.pdf'} · ${current.fileSize || '1,2 MB'}`} · Mở toàn
            màn ↗
          </Text>
        </View>

        {/* Annotation Toolbar matching Figma F078 */}
        <View className="flex-row items-center justify-between rounded-[16px] border border-[#e2e8f0] bg-white p-1.5">
          {(
            [
              { key: 'pen', label: 'Bút vẽ', Icon: Pencil },
              { key: 'highlight', label: 'Tô sáng', Icon: Highlighter },
              { key: 'note', label: 'Ghi chú', Icon: MessageSquareText },
              { key: 'eraser', label: 'Tẩy', Icon: Eraser },
              { key: 'undo', label: 'Hoàn tác', Icon: Undo2 },
            ] as const
          ).map(({ key, label, Icon }) => {
            const active = activeTool === key;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  setActiveTool(key);
                  if (key === 'undo') showToast('Đã hoàn tác nét chú thích gần nhất', 'info');
                }}
                className={`flex-1 items-center gap-1 rounded-[12px] py-2 ${
                  active ? 'bg-[#dbeafe]' : 'bg-transparent'
                }`}>
                <Icon size={18} color={active ? NetHocColors.primary : '#475569'} />
                <Text
                  className={`text-[11px] font-medium ${
                    active ? 'text-[#2563eb]' : 'text-[#475569]'
                  }`}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Submission Document Preview Card matching Figma Persona Page */}
        <View className="gap-3 rounded-[20px] border border-[#e2e8f0] bg-white p-4">
          <Text className="text-[11px] font-bold tracking-wider text-[#475569]">
            NGHIÊN CỨU NGƯỜI DÙNG / PERSONA
          </Text>
          <Text className="text-[20px] font-bold leading-[26px] text-[#0f172a]">
            Học tập linh hoạt, không bỏ lỡ tiến độ.
          </Text>

          <View className="flex-row items-center gap-3 rounded-[14px] bg-[#dbeafe] p-3">
            <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-white">
              <User size={20} color="#64748b" />
            </View>
            <View className="flex-1">
              <Text className="text-[14px] font-bold text-[#0f172a]">Mai · 21 tuổi</Text>
              <Text className="text-[12px] text-[#475569]">
                Sinh viên năm 3 · Làm thêm buổi tối
              </Text>
            </View>
          </View>

          <Text className="text-[13px] italic leading-[19px] text-[#475569]">
            &ldquo;Mình muốn biết hôm nay cần làm gì mà không phải mở từng học phần.&rdquo;
          </Text>

          <View className="gap-1">
            <Text className="text-[13px] font-bold text-[#0f172a]">Mục tiêu</Text>
            <Text className="text-[13px] leading-[19px] text-[#475569]">
              Hoàn thành bài đúng hạn, theo dõi tiến độ và chủ động cân bằng việc học với lịch làm
              thêm.
            </Text>
          </View>

          <View className="gap-1">
            <Text className="text-[13px] font-bold text-[#0f172a]">Khó khăn</Text>
            <Text className="text-[13px] leading-[19px] text-[#475569]">
              Thông báo phân tán; khó tìm hạn nộp. Mai đôi khi bỏ lỡ bài tập khi đổi ca làm.
            </Text>
          </View>

          {/* Lecturer Inline Annotation Pin */}
          <View className="gap-1 rounded-[12px] border border-[#f59e0b]/40 bg-[#fef3c7] p-3">
            <Text className="text-[12px] font-bold text-[#a45309]">
              GV Lý Quỳnh Trân · Ghi chú 1
            </Text>
            <Text className="text-[12px] leading-[18px] text-[#0f172a]">
              Bổ sung trích dẫn phỏng vấn làm bằng chứng cho pain point này.
            </Text>
          </View>

          {/* Pagination & Zoom Footer */}
          <View className="flex-row items-center justify-between border-t border-[#f1f5f9] pt-2.5">
            <Pressable
              onPress={() => setPage((p) => (p === 1 ? 2 : 1))}
              className="rounded-full bg-[#f8fafc] px-3 py-1">
              <Text className="text-[12px] font-semibold text-[#475569]">‹ Trang {page} / 2 ›</Text>
            </Pressable>
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => setZoom((z) => Math.max(75, z - 25))}
                className="h-7 w-7 items-center justify-center rounded-full bg-[#f1f5f9]">
                <Minus size={14} color="#475569" />
              </Pressable>
              <Text className="text-[12px] font-semibold text-[#0f172a]">{zoom}%</Text>
              <Pressable
                onPress={() => setZoom((z) => Math.min(150, z + 25))}
                className="h-7 w-7 items-center justify-center rounded-full bg-[#f1f5f9]">
                <Plus size={14} color="#475569" />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Mode Toggle: Chấm theo rubric | Nhập điểm trực tiếp */}
        <View className="flex-row rounded-full border border-[#e2e8f0] bg-white p-1">
          {(
            [
              { key: 'rubric', label: 'Chấm theo rubric' },
              { key: 'direct', label: 'Nhập điểm trực tiếp' },
            ] as const
          ).map((m) => {
            const active = gradingMode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setGradingMode(m.key)}
                className={`h-[40px] flex-1 items-center justify-center rounded-full ${
                  active ? 'bg-[#2563eb]' : 'bg-transparent'
                }`}>
                <Text
                  className={`text-[13px] font-semibold ${
                    active ? 'text-white' : 'text-[#475569]'
                  }`}>
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Rubric Card or Direct Input */}
        {gradingMode === 'rubric' ? (
          <View className="gap-3 rounded-[20px] bg-white p-4">
            <Text className="text-[16px] font-bold text-[#0f172a]">Rubric · 3 tiêu chí</Text>
            {rubric.map((crit) => (
              <View
                key={crit.id}
                className="gap-2 rounded-[14px] bg-[#f8fafc] p-3">
                <View className="flex-row items-center justify-between">
                  <Text className="flex-1 text-[14px] font-bold text-[#0f172a]">{crit.label}</Text>
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => adjustCriterion(crit.id, -0.5)}
                      className="h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white">
                      <Minus size={14} color="#475569" />
                    </Pressable>
                    <Text className="min-w-[44px] text-center text-[13px] font-bold text-[#2563eb]">
                      {String(crit.score).replace('.', ',')} / {crit.max}
                    </Text>
                    <Pressable
                      onPress={() => adjustCriterion(crit.id, 0.5)}
                      className="h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white">
                      <Plus size={14} color={NetHocColors.primary} />
                    </Pressable>
                  </View>
                </View>
                <Text className="text-[12px] text-[#475569]">{crit.comment}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View className="gap-2 rounded-[20px] bg-white p-4">
            <Text className="text-[14px] font-bold text-[#0f172a]">Nhập điểm trực tiếp (0–10)</Text>
            <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3.5">
              <TextInput
                value={directScore}
                onChangeText={(v) => {
                  setDirectScore(v);
                  setSavedState(false);
                }}
                keyboardType="decimal-pad"
                className="text-[16px] font-bold text-[#0f172a]"
              />
            </View>
          </View>
        )}

        {/* Total Score Summary Card */}
        <View className="flex-row items-center justify-between rounded-[18px] bg-[#dbeafe] px-4 py-3.5">
          <View>
            <Text className="text-[13px] font-semibold text-[#0f172a]">
              Điểm tổng (thang 10)
            </Text>
            <Text className="text-[12px] text-[#475569]">
              Lưu điểm không tự trả bài. Chú thích được lưu cùng điểm.
            </Text>
          </View>
          <Text className="text-[26px] font-bold text-[#2563eb]">
            {formatScoreVi(computedScore)}
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Bottom Controls matching Figma F078 */}
      <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-2">
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => handleNavigateStudent(-1)}
            className="h-[46px] flex-1 items-center justify-center rounded-full border border-[#2563eb] bg-white">
            <Text className="text-[13px] font-semibold text-[#2563eb]">‹ Sinh viên trước</Text>
          </Pressable>
          <Pressable
            onPress={() => handleNavigateStudent(1)}
            className="h-[46px] flex-1 items-center justify-center rounded-full border border-[#2563eb] bg-white">
            <Text className="text-[13px] font-semibold text-[#2563eb]">Sinh viên kế ›</Text>
          </Pressable>
        </View>

        {savedState ? (
          <Pressable
            onPress={() => router.push(ROUTES.LECTURER_ASSIGNMENTS.RETURN_SUBMISSIONS)}
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Nhận xét & trả bài ›</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleSaveScore}
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Lưu điểm & chấm bài kế</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
