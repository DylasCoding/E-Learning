import { LessonPreview } from '@/features/lessons/components/LessonPreview';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Download, Eye, FileText, Pause, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

type PreviewTab = 'lessons' | 'notes';
const SPEEDS = ['1×', '1.25×', '1.5×', '2×'] as const;

interface PreviewNote {
  id: string;
  timestamp: string;
  content: string;
}

/**
 * F067 — Xem trước bài giảng như sinh viên khớp Figma frame
 */
export default function LessonStudentPreviewScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LessonPreview />;
}
function DemoScreen() {
  const { title, chapter, courseName } = useLocalSearchParams<{
    title?: string;
    chapter?: string;
    courseName?: string;
    type?: string;
  }>();

  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [activeTab, setActiveTab] = useState<PreviewTab>('lessons');
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [notes, setNotes] = useState<PreviewNote[]>([]);
  const [noteInput, setNoteInput] = useState('');

  const displayCourse = courseName || 'Thiết kế giao diện UX01';
  const displayChapter = (chapter || 'Chương 1 · Nền tảng Design System').toUpperCase();
  const displayTitle = title
    ? title.startsWith('0')
      ? title
      : `02. ${title}`
    : '02. Thiết kế Component & Variants';

  const handleAddNote = () => {
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    setNotes((prev) => [
      { id: `note-${Date.now()}`, timestamp: playing ? '05:40' : '02:15', content: trimmed },
      ...prev,
    ]);
    setNoteInput('');
    showToast('Đã thêm ghi chú xem trước', 'success');
  };

  return (
    <SafeAreaView className="flex-1 bg-[#dbeafe]" edges={['top']}>
      {/* Top Preview Strip (#dbeafe, h-36) matching Figma F067 */}
      <View className="h-[36px] flex-row items-center justify-between bg-[#dbeafe] px-5">
        <View className="flex-row items-center gap-1.5">
          <Eye size={16} color={NetHocColors.primary} />
          <Text className="text-[12px] font-semibold text-[#2563eb]">Đang xem trước</Text>
        </View>
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_LESSONS.CREATE,
              params: { title: displayTitle.replace(/^\d+\.\s*/, '') },
            })
          }
          hitSlop={8}>
          <Text className="text-[14px] font-semibold text-[#2563eb]">Sửa</Text>
        </Pressable>
      </View>

      {/* Sub-header (h-48, bg-white) */}
      <View className="h-[48px] flex-row items-center justify-between bg-white px-5">
        <View className="flex-1 flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            className="h-[36px] w-[36px] items-start justify-center">
            <Image
              source={require('@/assets/figma/icon-back.svg')}
              style={{ width: 22, height: 22 }}
              contentFit="contain"
            />
          </Pressable>
          <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]" numberOfLines={1}>
            {displayCourse}
          </Text>
        </View>
        <Pressable
          onPress={() => showPreset('pdf', 'Đã tải video & tài liệu bài giảng')}
          hitSlop={8}
          className="h-[36px] w-[36px] items-end justify-center">
          <Download size={20} color="#0f172a" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}>
        {/* Full-bleed Video Player (h-180) using downloaded Figma asset */}
        <Pressable
          onPress={() => {
            setPlaying((p) => !p);
            showToast(playing ? 'Tạm dừng xem trước' : 'Đang phát xem trước video', 'info');
          }}
          className="relative h-[180px] w-full bg-slate-900">
          <Image
            source={require('@/assets/figma/lesson-preview-video.png')}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
          <View className="absolute inset-0 items-center justify-center bg-[#00000080]">
            <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-white/25">
              {playing ? (
                <Pause size={24} color="#ffffff" fill="#ffffff" />
              ) : (
                <Play size={24} color="#ffffff" fill="#ffffff" />
              )}
            </View>
          </View>

          {/* Timestamp & Progress Track */}
          <View className="absolute bottom-3 left-4 right-4 gap-2">
            <Text className="text-[12px] font-semibold text-white">
              {playing ? '05:40 / 20:00' : '02:15 / 20:00'}
            </Text>
            <View className="h-[3px] w-full justify-center rounded-full bg-white/35">
              <View
                className="h-[3px] rounded-full bg-[#2563eb]"
                style={{ width: playing ? '28%' : '12%' }}
              />
              <View
                className="absolute h-[10px] w-[10px] rounded-full bg-white"
                style={{ left: playing ? '27%' : '11%' }}
              />
            </View>
          </View>
        </Pressable>

        {/* Lesson Info Block */}
        <View className="gap-2 bg-white px-5 py-3.5">
          <View className="flex-row items-center justify-between">
            <Text className="flex-1 text-[12px] font-bold text-[#2563eb]" numberOfLines={1}>
              {displayChapter}
            </Text>
            <Pressable
              onPress={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
              className="rounded-full bg-[#f1f5f9] px-2.5 py-0.5">
              <Text className="text-[12px] font-semibold text-[#0f172a]">{SPEEDS[speedIdx]}</Text>
            </Pressable>
          </View>

          <Text className="text-[24px] font-bold leading-[30px] tracking-[-0.5px] text-[#0f172a]">
            {displayTitle}
          </Text>

          <View className="flex-row items-center justify-between pt-0.5">
            <Text className="text-[12px] text-[#475569]">
              ThS. Trần Quốc Bảo · Khoa Khoa học Máy tính
            </Text>
            <Pressable onPress={() => setMaterialsOpen(true)} hitSlop={8}>
              <Text className="text-[12px] font-semibold text-[#2563eb]">2 tài liệu ↗</Text>
            </Pressable>
          </View>
        </View>

        {/* 2 Underline Tabs (h-44) */}
        <View className="h-[44px] flex-row border-b border-[#e2e8f0] bg-white px-5">
          {(
            [
              { key: 'lessons', label: 'Bài giảng (2)' },
              { key: 'notes', label: `Ghi chú (${notes.length})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                className="relative flex-1 items-center justify-center">
                <Text
                  className={`text-[13px] ${
                    active ? 'font-semibold text-[#2563eb]' : 'text-[#475569]'
                  }`}>
                  {tab.label}
                </Text>
                {active ? (
                  <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563eb]" />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* Tab Body */}
        {activeTab === 'lessons' ? (
          <View className="gap-3 px-5 pt-4">
            <Text className="text-[14px] font-bold text-[#0f172a]">Bài giảng trong học phần</Text>

            {/* Row 01 */}
            <Pressable
              onPress={() => showToast('Đang xem trước bài 01', 'info')}
              className="flex-row items-center gap-3 rounded-[12px] bg-white px-3 py-2.5">
              <Text className="w-[22px] text-[13px] font-bold text-[#94a3b8]">01</Text>
              <View className="flex-1 gap-0.5">
                <Text className="text-[14px] font-semibold text-[#0f172a]">
                  Khái niệm giới hạn dãy số
                </Text>
                <View className="flex-row items-center gap-1.5">
                  <Text className="text-[12px] text-[#475569]">15 phút · Video</Text>
                  <CheckCircle2 size={14} color={NetHocColors.primary} />
                </View>
              </View>
              <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#2563eb]">
                <Play size={18} color="#ffffff" fill="#ffffff" />
              </View>
            </Pressable>

            {/* Row 03 (Highlighted preview row bg-#dbeafe) */}
            <Pressable
              onPress={() => setPlaying((p) => !p)}
              className="flex-row items-center gap-3 rounded-[12px] bg-[#dbeafe] px-3 py-2.5">
              <Text className="w-[22px] text-[13px] font-bold text-[#2563eb]">03</Text>
              <View className="flex-1 gap-0.5">
                <Text className="text-[14px] font-semibold text-[#0f172a]">
                  {displayTitle.replace(/^\d+\.\s*/, '')}
                </Text>
                <Text className="text-[12px] font-medium text-[#2563eb]">
                  20 phút · Bản xem trước
                </Text>
              </View>
              <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#2563eb]">
                {playing ? (
                  <Pause size={18} color="#ffffff" fill="#ffffff" />
                ) : (
                  <Play size={18} color="#ffffff" fill="#ffffff" />
                )}
              </View>
            </Pressable>
          </View>
        ) : (
          <View className="gap-3 px-5 pt-4">
            <View className="gap-2 rounded-[16px] bg-white p-3.5">
              <Text className="text-[12px] font-semibold text-[#2563eb]">
                Thêm ghi chú tại {playing ? '05:40' : '02:15'}
              </Text>
              <TextInput
                value={noteInput}
                onChangeText={setNoteInput}
                placeholder="Nhập ghi chú thử nghiệm như sinh viên…"
                placeholderTextColor="#94a3b8"
                multiline
                className="min-h-[64px] text-[14px] text-[#0f172a]"
                textAlignVertical="top"
              />
              <Pressable
                onPress={handleAddNote}
                className="h-[38px] self-end items-center justify-center rounded-full bg-[#2563eb] px-4">
                <Text className="text-[13px] font-semibold text-white">Lưu ghi chú</Text>
              </Pressable>
            </View>

            {notes.length === 0 ? (
              <Text className="py-4 text-center text-[13px] text-[#475569]">
                Chưa có ghi chú nào trong phiên xem trước.
              </Text>
            ) : (
              notes.map((n) => (
                <View key={n.id} className="gap-1 rounded-[14px] bg-white p-3.5">
                  <Text className="text-[12px] font-semibold text-[#2563eb]">{n.timestamp}</Text>
                  <Text className="text-[14px] leading-[20px] text-[#0f172a]">{n.content}</Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Fixed Bottom Pill CTA matching Figma F067 */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-3">
        <Pressable
          onPress={() => {
            showToast('Đã hoàn thành xem trước bài giảng', 'success');
            router.replace(ROUTES.LECTURER_LESSONS.MANAGE);
          }}
          className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
          <Text className="text-[14px] font-semibold text-white">Hoàn thành & học tiếp →</Text>
        </Pressable>
      </View>

      {/* Attached Materials Sheet */}
      <BottomSheet
        visible={materialsOpen}
        title="Tài liệu đính kèm (2)"
        onClose={() => setMaterialsOpen(false)}>
        <View className="gap-2.5 pb-2">
          {[
            { name: 'Tóm tắt lý thuyết đạo hàm.pdf', meta: 'PDF · 3,2 MB · 12 trang' },
            { name: 'Bai_tap_dao_ham_co_ban.docx', meta: 'DOCX · 0,4 MB · 10 câu luyện tập' },
          ].map((item) => (
            <Pressable
              key={item.name}
              onPress={() => {
                showPreset('pdf', `Đã tải ${item.name}`);
                setMaterialsOpen(false);
              }}
              className="flex-row items-center gap-3 rounded-[14px] bg-[#f8fafc] p-3">
              <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-[#dbeafe]">
                <FileText size={20} color={NetHocColors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-semibold text-[#0f172a]">{item.name}</Text>
                <Text className="text-[12px] text-[#475569]">{item.meta}</Text>
              </View>
              <Download size={18} color={NetHocColors.primary} />
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
