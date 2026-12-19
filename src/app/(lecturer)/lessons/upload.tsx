import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CloudUpload,
  FileText,
  Globe,
  Plus,
  Video,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  attachCaptions,
  createDraftLesson,
  uploadLessonContent,
  type LessonKind,
  type PickedLessonFile,
} from '@/features/lessons/services/lessonUpload';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MAX_BYTES = 500 * 1024 * 1024;
const ACCEPT: Record<LessonKind, string[]> = {
  video: ['video/mp4'],
  pdf: ['application/pdf'],
  reading: ['application/pdf', DOCX],
};
const ACCEPT_LABEL: Record<LessonKind, string> = {
  video: 'Video MP4 · Tối đa 500 MB',
  pdf: 'Tệp PDF · Tối đa 500 MB',
  reading: 'PDF hoặc DOCX · DOCX tối đa 32 MB',
};

type UploadState = 'idle' | 'uploading' | 'error' | 'done';

const mb = (bytes?: number) =>
  bytes ? `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB` : '';

/** Guesses the MIME type when the picker does not report one (some Android providers). */
function mimeOf(asset: DocumentPicker.DocumentPickerAsset) {
  if (asset.mimeType) return asset.mimeType;
  const name = asset.name.toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.mp4')) return 'video/mp4';
  if (name.endsWith('.docx')) return DOCX;
  return '';
}

/**
 * F065 — Tải lên nội dung bài giảng. Picks a real file, creates the lesson as a hidden draft
 * and uploads the file to it; "Dùng tệp này" continues to publishing.
 */
export default function LecturerLessonUploadScreen() {
  const params = useLocalSearchParams<{
    classId?: string;
    title?: string;
    type?: string;
    description?: string;
    chapter?: string;
  }>();
  const kind: LessonKind = params.type === 'pdf' || params.type === 'reading' ? params.type : 'video';
  const showToast = useToastStore((s) => s.show);
  const classes = useMockDbStore((s) => s.classes);
  const lessons = useMockDbStore((s) => s.lessons);

  const cls = classes.find((c) => c.id === params.classId) ?? classes[0];
  const classLessons = useMemo(
    () => lessons.filter((l) => l.classId === cls?.id),
    [lessons, cls?.id]
  );

  const [picked, setPicked] = useState<PickedLessonFile | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [displayName, setDisplayName] = useState(params.title || 'Bài giảng mới');
  const [fileId, setFileId] = useState<string | null>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const [captionBusy, setCaptionBusy] = useState(false);
  // The draft lesson is created once and reused when the upload is retried or the file changed.
  const [lessonId, setLessonId] = useState<string | null>(null);

  const startUpload = async (file: PickedLessonFile) => {
    setUploadState('uploading');
    setProgress(0);
    setErrorMessage('');
    setFileId(null);
    setCaption(null);
    if (APP_CONFIG.useMockApi) {
      setProgress(100);
      setUploadState('done');
      return;
    }
    try {
      if (!cls) throw new Error('Bạn chưa có lớp học nào để thêm bài giảng.');
      let draftId = lessonId;
      if (!draftId) {
        const lastChapter = [...classLessons].sort((a, b) => b.order - a.order)[0]?.chapterTitle;
        const lesson = await createDraftLesson(cls.id, {
          title: displayName.trim() || 'Bài giảng mới',
          chapter: params.chapter || lastChapter || 'Chương mới',
          kind,
          content: params.description || displayName,
          order: classLessons.length + 1,
        });
        draftId = lesson.id;
        setLessonId(draftId);
      }
      const stored = await uploadLessonContent(draftId, file, (ratio) =>
        setProgress(Math.round(ratio * 100))
      );
      setFileId(stored.id);
      setUploadState('done');
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Tải lên thất bại, vui lòng thử lại.');
      setUploadState('error');
    }
  };

  const pickFile = async () => {
    if (uploadState === 'uploading') return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ACCEPT[kind],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    const mime = mimeOf(asset);
    if (!ACCEPT[kind].includes(mime)) {
      showToast(`Không hỗ trợ tệp này. ${ACCEPT_LABEL[kind]}.`, 'error');
      return;
    }
    if (asset.size && asset.size > MAX_BYTES) {
      showToast(`Tệp ${asset.name} (${mb(asset.size)}) vượt quá 500 MB.`, 'error');
      return;
    }
    const file = { uri: asset.uri, name: asset.name, mime, size: asset.size };
    setPicked(file);
    void startUpload(file);
  };

  const pickCaption = async () => {
    if (!fileId || captionBusy) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/x-subrip', 'text/vtt', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!/\.(srt|vtt)$/i.test(asset.name)) {
      showToast('Phụ đề phải là tệp .srt hoặc .vtt', 'error');
      return;
    }
    setCaptionBusy(true);
    try {
      await attachCaptions(fileId, { uri: asset.uri, name: asset.name });
      setCaption(asset.name);
      showToast(`Đã gắn phụ đề ${asset.name}.`, 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Không gắn được phụ đề', 'error');
    } finally {
      setCaptionBusy(false);
    }
  };

  const tone =
    uploadState === 'error'
      ? { bg: '#fee2e2', bar: '#b91c1c', pill: '#fecaca' }
      : uploadState === 'done'
        ? { bg: '#dcfce7', bar: '#15803d', pill: '#bbf7d0' }
        : { bg: '#ffffff', bar: '#2563eb', pill: '#dbeafe' };
  const uploadedBytes = picked?.size ? (picked.size * progress) / 100 : 0;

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
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Tải lên nội dung</Text>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 110, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[24px] font-bold text-[#0f172a] tracking-[-0.6px]">
          Thêm nội dung bài giảng
        </Text>
        <Text className="text-[14px] text-[#475569]">
          {displayName} · {cls?.name ?? 'Chưa chọn lớp'}
        </Text>

        {/* 2 Source Buttons (pill outline). The system picker also lists Google Drive. */}
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={pickFile}
            className="flex-1 h-[48px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Từ thiết bị</Text>
          </Pressable>
          <Pressable
            onPress={pickFile}
            className="flex-1 h-[48px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Google Drive</Text>
          </Pressable>
        </View>

        {/* Dashed Upload Zone */}
        <Pressable
          onPress={pickFile}
          className="bg-[#dbeafe] border border-dashed border-[#cbd5e1] rounded-[12px] p-4 min-h-[140px] items-center justify-center gap-2"
        >
          <CloudUpload size={24} color="#64748b" />
          <Text className="text-[14px] font-semibold text-[#2563eb] text-center">
            {kind === 'video' ? 'Chọn video bài giảng' : 'Chọn tài liệu bài giảng'}
          </Text>
          <Text className="text-[12px] text-[#475569] text-center">{ACCEPT_LABEL[kind]}</Text>
        </Pressable>

        {/* Upload Status Card (Uploading / Error / Done) */}
        {picked ? (
          <View className="rounded-[20px] p-4 gap-3.5" style={{ backgroundColor: tone.bg }}>
            <View className="flex-row items-center gap-3">
              {uploadState === 'error' ? (
                <AlertCircle size={24} color="#b91c1c" />
              ) : uploadState === 'done' ? (
                <CheckCircle2 size={24} color="#15803d" />
              ) : picked.mime === 'video/mp4' ? (
                <Video size={24} color="#64748b" />
              ) : (
                <FileText size={24} color="#64748b" />
              )}
              <View className="flex-1 gap-0.5">
                <Text numberOfLines={1} className="text-[14px] font-semibold text-[#0f172a]">
                  {picked.name}
                </Text>
                <Text className="text-[12px] text-[#475569]">
                  {[mb(picked.size), picked.mime === 'video/mp4' ? 'Video' : picked.mime === DOCX ? 'DOCX' : 'PDF']
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              {uploadState === 'uploading' ? <ActivityIndicator color={NetHocColors.primary} /> : null}
            </View>

            <View className="gap-2.5">
              <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
                <View
                  className="h-full rounded-full"
                  style={{ width: `${uploadState === 'done' ? 100 : progress}%`, backgroundColor: tone.bar }}
                />
              </View>
              <View className="flex-row items-center justify-between">
                <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: tone.pill }}>
                  <Text className="text-[12px] font-semibold" style={{ color: tone.bar }}>
                    {uploadState === 'error'
                      ? 'Tải lên thất bại'
                      : uploadState === 'done'
                        ? 'Tải lên hoàn tất'
                        : `Đang tải · ${progress}%`}
                  </Text>
                </View>
                {picked.size ? (
                  <Text className="text-[12px] text-[#475569]">
                    {uploadState === 'done' ? mb(picked.size) : `${mb(uploadedBytes) || '0 MB'} / ${mb(picked.size)}`}
                  </Text>
                ) : null}
              </View>
            </View>

            <Text className="text-[12px] text-[#475569] leading-[18px]">
              {uploadState === 'error'
                ? errorMessage
                : uploadState === 'done'
                  ? 'Tệp đã sẵn sàng. Bài giảng đang ở dạng nháp, sinh viên chưa thấy cho tới khi bạn đăng.'
                  : 'Giữ màn hình này mở cho tới khi tải xong.'}
            </Text>
          </View>
        ) : null}

        {/* Tên hiển thị */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-semibold text-[#0f172a]">Tên hiển thị</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              editable={!lessonId}
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Phụ đề video */}
        {kind === 'video' ? (
          <Pressable
            onPress={pickCaption}
            disabled={!fileId || captionBusy}
            className="bg-white rounded-[12px] p-3.5 flex-row items-center gap-3"
            style={{ opacity: fileId ? 1 : 0.5 }}
          >
            <Globe size={22} color="#64748b" />
            <View className="flex-1 gap-0.5">
              <Text className="text-[14px] font-semibold text-[#0f172a]">{caption ?? 'Thêm phụ đề'}</Text>
              <Text className="text-[12px] text-[#475569]">
                {caption ? 'Đã thêm' : fileId ? 'Tùy chọn · Tệp SRT hoặc VTT' : 'Tải video lên trước'}
              </Text>
            </View>
            {captionBusy ? (
              <ActivityIndicator color={NetHocColors.primary} />
            ) : caption ? (
              <Check size={20} color={NetHocColors.success} />
            ) : (
              <Plus size={20} color="#64748b" />
            )}
          </Pressable>
        ) : null}
      </ScrollView>

      {/* Fixed Primary Action Pill */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-5">
        {uploadState === 'idle' && (
          <Pressable
            onPress={pickFile}
            className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">Chọn tệp</Text>
          </Pressable>
        )}
        {uploadState === 'uploading' && (
          <View className="h-[52px] rounded-full bg-[#afafaf] items-center justify-center">
            <Text className="text-[14px] font-semibold text-[#484848]">Đang tải lên… {progress}%</Text>
          </View>
        )}
        {uploadState === 'error' && picked && (
          <Pressable
            onPress={() => void startUpload(picked)}
            className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">Thử tải lại</Text>
          </Pressable>
        )}
        {uploadState === 'done' && (
          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_LESSONS.PUBLISH,
                params: {
                  classId: cls?.id ?? params.classId ?? '',
                  title: displayName.trim() || 'Bài giảng mới',
                  type: kind,
                  ...(lessonId ? { lessonId } : {}),
                  ...(params.chapter ? { chapter: params.chapter } : {}),
                },
              })
            }
            className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">
              {kind === 'video' ? 'Dùng video này' : 'Dùng tệp này'}
            </Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
