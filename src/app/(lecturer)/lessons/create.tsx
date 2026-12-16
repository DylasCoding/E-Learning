import { LessonDraft } from '@/features/lessons/components/LessonDraft';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CheckCircle2,
  ChevronRight,
  Paperclip,
  Pencil,
  RefreshCw,
  Video,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

type LessonFormat = 'video' | 'reading' | 'pdf';

export default function LecturerCreateLessonScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LessonDraft />;
}
function DemoScreen() {
  const { classId, title: initialTitle, attachedDoc } = useLocalSearchParams<{
    classId?: string;
    title?: string;
    attachedDoc?: string;
  }>();
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [title, setTitle] = useState(initialTitle || 'Định nghĩa đạo hàm');
  const [format, setFormat] = useState<LessonFormat>('video');
  const [description, setDescription] = useState(
    'Sinh viên nắm được định nghĩa đạo hàm tại một điểm, hiểu ý nghĩa hình học và vật lý của đạo hàm.'
  );
  const [savingState, setSavingState] = useState<'saved' | 'saving'>('saved');
  const [lastSavedTime, setLastSavedTime] = useState('09:40');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const triggerAutoSave = () => {
    setSavingState('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setLastSavedTime(`${hh}:${mm}`);
      setSavingState('saved');
    }, 650);
  };

  const handleSaveDraft = () => {
    if (!title.trim()) {
      showPreset('required');
      return;
    }
    showToast('Đã lưu bản nháp bài giảng.', 'success');
    router.back();
  };

  const handleContinue = () => {
    if (!title.trim()) {
      showPreset('required');
      return;
    }
    router.push({
      pathname: ROUTES.LECTURER_LESSONS.UPLOAD,
      params: {
        classId: classId || 'cls-ux01',
        title: title.trim(),
        type: format,
      },
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Header */}
      <View className="bg-[#f8fafc] h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Tạo bài giảng</Text>
        <View className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 110, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Row: Nháp badge + Xem trước link */}
        <View className="flex-row items-center justify-between">
          <View className="bg-[#f1f5f9] px-2.5 py-1 rounded-full">
            <Text className="text-[12px] font-semibold text-[#475569]">
              {savingState === 'saving' ? 'Đang lưu…' : 'Nháp'}
            </Text>
          </View>
          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                params: {
                  title: title.trim() || 'Thiết kế Component & Variants',
                  courseName: 'Thiết kế giao diện UX01',
                },
              })
            }
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Xem trước</Text>
          </Pressable>
        </View>

        <Text className="text-[12px] text-[#475569]">
          Thiết kế giao diện UX01 · Chương 1 · ThS. Trần Quốc Bảo
        </Text>

        {/* Tiêu đề bài giảng * */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-semibold text-[#0f172a]">Tiêu đề bài giảng *</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                triggerAutoSave();
              }}
              placeholder="Nhập tiêu đề bài giảng"
              placeholderTextColor="#94a3b8"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Segmented Pill: Video | Bài đọc | PDF */}
        <View className="bg-white border border-[#e2e8f0] rounded-full p-1 flex-row gap-1">
          {(
            [
              { key: 'video', label: 'Video' },
              { key: 'reading', label: 'Bài đọc' },
              { key: 'pdf', label: 'PDF' },
            ] as const
          ).map((opt) => {
            const active = format === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  setFormat(opt.key);
                  triggerAutoSave();
                }}
                className={`flex-1 h-[44px] rounded-full items-center justify-center ${
                  active ? 'bg-[#2563eb]' : 'bg-white'
                }`}
              >
                <Text
                  className={`text-[14px] font-semibold ${
                    active ? 'text-white' : 'text-[#0f172a]'
                  }`}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Mô tả bài giảng */}
        <View className="gap-2">
          <Text className="text-[14px] font-semibold text-[#0f172a]">Mô tả bài giảng</Text>
          <View className="bg-white border border-[#e2e8f0] rounded-[12px] p-[14px] min-h-[128px]">
            <TextInput
              value={description}
              onChangeText={(t) => {
                setDescription(t);
                triggerAutoSave();
              }}
              multiline
              textAlignVertical="top"
              placeholder="Mô tả mục tiêu học tập của bài giảng..."
              placeholderTextColor="#94a3b8"
              className="text-[14px] text-[#0f172a] leading-[20px] min-h-[100px]"
            />
          </View>
        </View>

        {/* Video đính kèm card -> F065 Upload */}
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_LESSONS.UPLOAD,
              params: {
                classId: classId || 'cls-ux01',
                title: title.trim() || 'Định nghĩa đạo hàm',
                type: format,
              },
            })
          }
          className="bg-[#dbeafe] rounded-[12px] p-3 flex-row items-center gap-3"
        >
          <Video size={24} color="#64748b" />
          <View className="flex-1 gap-1">
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              {attachedDoc || 'Dinh_nghia_dao_ham.mp4'}
            </Text>
            <Text className="text-[12px] text-[#475569]">20 phút · 142 MB · Đã tải lên</Text>
          </View>
          <Pencil size={20} color="#64748b" />
        </Pressable>

        {/* Tài liệu đi kèm card -> F068 Library */}
        <Pressable
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_LESSONS.LIBRARY,
              params: { classId: classId || 'cls-ux01' },
            })
          }
          className="bg-white rounded-[12px] p-3 flex-row items-center gap-2.5"
        >
          <Paperclip size={20} color="#64748b" />
          <View className="flex-1 gap-1">
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              Bài tập đạo hàm cơ bản
            </Text>
            <Text className="text-[12px] text-[#475569]">10 câu · Đã gắn bài tập</Text>
          </View>
          <ChevronRight size={20} color="#64748b" />
        </Pressable>

        {/* Auto-save Status Row */}
        <View className="flex-row items-center gap-2">
          {savingState === 'saving' ? (
            <RefreshCw size={18} color={NetHocColors.primary} />
          ) : (
            <CheckCircle2 size={18} color="#94a3b8" />
          )}
          <Text className="flex-1 text-[12px] text-[#475569]">
            {savingState === 'saving'
              ? 'Đang tự động lưu thay đổi…'
              : `Đã lưu lúc ${lastSavedTime} · Chỉ giảng viên nhìn thấy`}
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Bottom Actions (2 Pill Buttons matching Figma F064) */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-5 flex-row gap-2.5">
        <Pressable
          onPress={handleSaveDraft}
          className="w-[140px] h-[52px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-[#2563eb]">Lưu nháp</Text>
        </Pressable>
        <Pressable
          onPress={handleContinue}
          className="flex-1 h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">Tiếp tục đăng</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
