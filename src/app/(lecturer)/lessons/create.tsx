import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Eye,
  FolderOpen,
  RefreshCw,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { type MockLesson } from '@/mocks';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

type UploadState = 'idle' | 'uploading' | 'error' | 'done';

/**
 * F064 (Tạo bài giảng có tự động lưu nháp) & F065 (Upload media: đang tải / lỗi / hoàn tất)
 */
export default function CreateLessonScreen() {
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [title, setTitle] = useState('Bài 05: Nguyên lý phân cấp thị giác trong Mobile UI');
  const [chapter, setChapter] = useState('Chương 2 · Quy trình UX Research');
  const [lessonType, setLessonType] = useState<MockLesson['type']>('video');
  const [description, setDescription] = useState(
    'Tìm hiểu cách dùng kích thước chữ, độ tương phản và khoảng trắng để dẫn dắt mắt người dùng trên màn hình nhỏ.'
  );
  const [draftState, setDraftState] = useState<'saved' | 'saving'>('saved');

  // F065 Upload state machine
  const [uploadState, setUploadState] = useState<UploadState>('done');
  const [uploadProgress, setUploadProgress] = useState(64);
  const [uploadedFileName, setUploadedFileName] = useState(
    'Bai05_Phan_cap_thi_giac_1080p.mp4'
  );

  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleDraftSave = () => {
    setDraftState('saving');
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      setDraftState('saved');
    }, 650);
  };

  useEffect(() => {
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, []);

  const startMockUpload = () => {
    setUploadState('uploading');
    setUploadProgress(64);
    setUploadedFileName(
      lessonType === 'video'
        ? 'Bai05_Phan_cap_thi_giac_1080p.mp4'
        : 'Slide_Bai05_Visual_Hierarchy.pdf'
    );
  };

  const handleContinuePublish = () => {
    if (!title.trim()) {
      showPreset('required', 'Vui lòng nhập tên bài giảng');
      return;
    }
    if (uploadState === 'uploading') {
      showToast('Vui lòng đợi tệp tải lên hoàn tất', 'warning');
      return;
    }
    if (uploadState === 'error') {
      showToast('Tệp tải lên đang gặp lỗi, hãy thử tải lại trước khi đăng', 'warning');
      return;
    }
    router.push({
      pathname: ROUTES.LECTURER_LESSONS.PUBLISH,
      params: {
        title: title.trim(),
        chapter: chapter.trim() || 'Chương 1 · Nền tảng Design System',
        type: lessonType,
      },
    });
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Header with auto-save draft indicator (F064) */}
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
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
          <Text className="text-[16px] font-bold text-ink-primary">Tạo bài giảng</Text>
        </View>

        <Badge
          label={draftState === 'saving' ? 'Đang lưu nháp…' : 'Nháp · Đã lưu'}
          tone={draftState === 'saving' ? 'warning' : 'success'}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Basic Metadata Card */}
        <View className="gap-4 rounded-[20px] bg-surface p-4">
          <TextField
            label="Tên bài giảng"
            required
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              scheduleDraftSave();
            }}
            placeholder="VD: Bài 05: Phân cấp thị giác trong Mobile UI"
          />

          <TextField
            label="Thuộc chương"
            value={chapter}
            onChangeText={(text) => {
              setChapter(text);
              scheduleDraftSave();
            }}
            placeholder="VD: Chương 2 · Quy trình UX Research"
          />

          {/* Content Type Selector */}
          <View className="gap-2">
            <Text className="text-[13px] font-semibold text-ink-primary">Loại nội dung</Text>
            <View className="flex-row gap-2">
              {(
                [
                  { key: 'video', label: 'Video' },
                  { key: 'reading', label: 'Bài đọc' },
                  { key: 'pdf', label: 'Slide / PDF' },
                ] as const
              ).map((item) => {
                const active = lessonType === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      setLessonType(item.key);
                      scheduleDraftSave();
                    }}
                    className={cn(
                      'flex-1 items-center rounded-[12px] border py-2.5',
                      active
                        ? 'border-primary bg-primary-soft'
                        : 'border-border bg-background'
                    )}>
                    <Text
                      className={cn(
                        'text-[13px] font-semibold',
                        active ? 'text-primary' : 'text-ink-secondary'
                      )}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-ink-primary">Mô tả nội dung</Text>
            <TextInput
              value={description}
              onChangeText={(text) => {
                setDescription(text);
                scheduleDraftSave();
              }}
              multiline
              textAlignVertical="top"
              placeholder="Tóm tắt mục tiêu và nội dung chính của bài giảng…"
              placeholderTextColor="#94a3b8"
              className="min-h-[96px] rounded-[14px] border border-border bg-background p-3.5 text-[14px] leading-[21px] text-ink-primary"
            />
          </View>
        </View>

        {/* F065 Media Upload Card with all 3 Figma states */}
        <View className="gap-3.5 rounded-[20px] bg-surface p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] font-bold text-ink-primary">Tệp bài giảng & Media</Text>
            <Pressable
              onPress={() => router.push(ROUTES.LECTURER_LESSONS.LIBRARY)}
              className="flex-row items-center gap-1">
              <FolderOpen size={14} color={NetHocColors.primary} />
              <Text className="text-[12px] font-semibold text-primary">Từ thư viện</Text>
            </Pressable>
          </View>

          {uploadState === 'idle' ? (
            <Pressable
              onPress={startMockUpload}
              className="items-center gap-2 rounded-[16px] border border-dashed border-primary bg-primary-soft/50 px-4 py-7">
              <CloudUpload size={28} color={NetHocColors.primary} />
              <Text className="text-[14px] font-bold text-primary">
                Nhấn để chọn tệp tải lên
              </Text>
              <Text className="text-[12px] text-ink-secondary">
                Hỗ trợ MP4, PDF, PPTX · Tối đa 200 MB
              </Text>
            </Pressable>
          ) : null}

          {uploadState === 'uploading' ? (
            <View className="gap-3 rounded-[16px] bg-primary-soft p-4">
              <View className="flex-row items-center justify-between">
                <Text className="flex-1 text-[13px] font-bold text-ink-primary" numberOfLines={1}>
                  {uploadedFileName}
                </Text>
                <Text className="text-[12px] font-bold text-primary">
                  Đang tải · {uploadProgress}%
                </Text>
              </View>
              <View className="h-2 overflow-hidden rounded-full bg-surface">
                <View
                  style={{ width: `${uploadProgress}%` }}
                  className="h-full rounded-full bg-primary"
                />
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[12px] text-ink-secondary">43.8 MB / 68.5 MB</Text>
                <Pressable onPress={() => setUploadState('idle')}>
                  <Text className="text-[12px] font-semibold text-[#b91c1c]">Hủy tải lên</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {uploadState === 'error' ? (
            <View className="gap-3 rounded-[16px] bg-[#fee2e2] p-4">
              <View className="flex-row items-center gap-2.5">
                <AlertTriangle size={20} color={NetHocColors.error} />
                <View className="flex-1">
                  <Text className="text-[13px] font-bold text-[#b91c1c]">
                    Lỗi tải lên · Mất kết nối mạng
                  </Text>
                  <Text className="text-[12px] text-[#b91c1c]/80" numberOfLines={1}>
                    {uploadedFileName}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  setUploadState('done');
                  showToast('Tải tệp lên thành công', 'success');
                }}
                className="flex-row items-center justify-center gap-1.5 self-start rounded-[10px] bg-surface px-3.5 py-2">
                <RefreshCw size={14} color={NetHocColors.error} />
                <Text className="text-[12px] font-bold text-[#b91c1c]">Thử tải lại</Text>
              </Pressable>
            </View>
          ) : null}

          {uploadState === 'done' ? (
            <View className="gap-2.5 rounded-[16px] bg-[#dcfce7] p-4">
              <View className="flex-row items-center gap-2.5">
                <CheckCircle2 size={20} color={NetHocColors.success} />
                <View className="flex-1">
                  <Text className="text-[13px] font-bold text-[#15803d]">
                    Hoàn tất · Sẵn sàng sử dụng
                  </Text>
                  <Text className="text-[12px] text-[#15803d]/80" numberOfLines={1}>
                    {uploadedFileName} · 68.5 MB
                  </Text>
                </View>
              </View>
              <Pressable onPress={() => setUploadState('idle')} className="self-start">
                <Text className="text-[12px] font-semibold text-[#15803d] underline">
                  Thay đổi tệp khác
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* Quick F065 Upload State Switcher for Prototype QA */}
          <View className="flex-row flex-wrap items-center gap-1.5 pt-1">
            <Text className="text-[11px] font-medium text-ink-secondary">Trạng thái F065:</Text>
            {(
              [
                { key: 'uploading', label: 'Đang tải 64%' },
                { key: 'error', label: 'Lỗi mạng' },
                { key: 'done', label: 'Hoàn tất' },
              ] as const
            ).map((st) => (
              <Pressable
                key={st.key}
                onPress={() => {
                  setUploadState(st.key);
                  if (st.key === 'uploading') setUploadProgress(64);
                }}
                className={cn(
                  'rounded-full px-2.5 py-1',
                  uploadState === st.key ? 'bg-primary' : 'bg-background'
                )}>
                <Text
                  className={cn(
                    'text-[11px] font-semibold',
                    uploadState === st.key ? 'text-white' : 'text-ink-secondary'
                  )}>
                  {st.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Dual Actions: Preview as Student (F067) + Continue Publish (F066) */}
      <View className="gap-2.5 border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          variant="outline"
          label="Xem trước như sinh viên"
          leftIcon={<Eye size={16} color={NetHocColors.primary} />}
          onPress={() =>
            router.push({
              pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
              params: {
                title: title.trim() || 'Bài giảng mới',
                chapter: chapter.trim() || 'Chương 1',
                type: lessonType,
                description: description.trim(),
              },
            })
          }
        />
        <Button label="Tiếp tục đăng & hẹn giờ →" onPress={handleContinuePublish} />
      </View>
    </ScreenContainer>
  );
}
