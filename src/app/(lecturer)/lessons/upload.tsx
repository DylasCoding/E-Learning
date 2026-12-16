import { LessonUpload } from '@/features/lessons/components/LessonUpload';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CloudUpload,
  Globe,
  Plus,
  Video,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useToastStore } from '@/store';

const BACK_ICON = require('@/assets/figma/icon-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

type UploadState = 'uploading' | 'error' | 'done';

export default function LecturerLessonUploadScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LessonUpload />;
}
function DemoScreen() {
  const { classId, title, type } = useLocalSearchParams<{
    classId?: string;
    title?: string;
    type?: string;
  }>();
  const showToast = useToastStore((s) => s.show);

  const [uploadState, setUploadState] = useState<UploadState>('uploading');
  const [progress, setProgress] = useState(64);
  const [displayName, setDisplayName] = useState(title || 'Định nghĩa đạo hàm');
  const [hasSubtitle, setHasSubtitle] = useState(false);

  // F065 prototype AFTER_DELAY: 64% -> 100% done smoothly
  useEffect(() => {
    if (uploadState !== 'uploading') return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setUploadState('done');
          setHasSubtitle(true);
          return 100;
        }
        return Math.min(100, prev + 12);
      });
    }, 900);
    return () => clearInterval(timer);
  }, [uploadState]);

  const uploadedMb = ((142 * progress) / 100).toFixed(1).replace('.', ',');

  const startFreshUpload = (sourceLabel: string) => {
    setUploadState('uploading');
    setProgress(64);
    showToast(`Đang tải tệp từ ${sourceLabel}…`, 'info');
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
          {displayName} · Thiết kế giao diện UX01
        </Text>

        {/* 2 Source Buttons (pill outline) */}
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => startFreshUpload('thiết bị')}
            className="flex-1 h-[48px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Từ thiết bị</Text>
          </Pressable>
          <Pressable
            onPress={() => startFreshUpload('Google Drive')}
            className="flex-1 h-[48px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Google Drive</Text>
          </Pressable>
        </View>

        {/* Dashed Upload Zone */}
        <Pressable
          onPress={() => startFreshUpload('thiết bị')}
          className="bg-[#dbeafe] border border-dashed border-[#cbd5e1] rounded-[12px] p-4 min-h-[140px] items-center justify-center gap-2"
        >
          <CloudUpload size={24} color="#64748b" />
          <Text className="text-[14px] font-semibold text-[#2563eb] text-center">
            Chọn video hoặc tài liệu
          </Text>
          <Text className="text-[12px] text-[#475569] text-center">
            MP4, PDF, DOCX · Tối đa 500 MB
          </Text>
        </Pressable>

        {/* Upload Status Card (3 Figma States: Uploading / Error / Done) */}
        <View
          className="rounded-[20px] p-4 gap-3.5"
          style={{
            backgroundColor:
              uploadState === 'error'
                ? '#fee2e2'
                : uploadState === 'done'
                  ? '#dcfce7'
                  : '#ffffff',
          }}
        >
          <View className="flex-row items-center gap-3">
            {uploadState === 'error' ? (
              <AlertCircle size={24} color="#b91c1c" />
            ) : uploadState === 'done' ? (
              <CheckCircle2 size={24} color="#15803d" />
            ) : (
              <Video size={24} color="#64748b" />
            )}
            <View className="flex-1 gap-0.5">
              <Text className="text-[14px] font-semibold text-[#0f172a]">
                Dinh_nghia_dao_ham.mp4
              </Text>
              <Text className="text-[12px] text-[#475569]">142 MB · Video 20 phút</Text>
            </View>
            {uploadState === 'uploading' ? (
              <Pressable onPress={() => setUploadState('error')} hitSlop={8}>
                <X size={22} color="#64748b" />
              </Pressable>
            ) : (
              <Image source={MORE_ICON} style={{ width: 18, height: 18 }} contentFit="contain" />
            )}
          </View>

          {/* Progress Bar + Status Pill */}
          <View className="gap-2.5">
            <View className="h-[6px] rounded-full bg-[#e2e8f0] overflow-hidden">
              <View
                className="h-full rounded-full"
                style={{
                  width: `${uploadState === 'done' ? 100 : progress}%`,
                  backgroundColor:
                    uploadState === 'error'
                      ? '#b91c1c'
                      : uploadState === 'done'
                        ? '#15803d'
                        : '#2563eb',
                }}
              />
            </View>

            <View className="flex-row items-center justify-between">
              <View
                className="px-2.5 py-1 rounded-full"
                style={{
                  backgroundColor:
                    uploadState === 'error'
                      ? '#fecaca'
                      : uploadState === 'done'
                        ? '#bbf7d0'
                        : '#dbeafe',
                }}
              >
                <Text
                  className="text-[12px] font-semibold"
                  style={{
                    color:
                      uploadState === 'error'
                        ? '#b91c1c'
                        : uploadState === 'done'
                          ? '#15803d'
                          : '#2563eb',
                  }}
                >
                  {uploadState === 'error'
                    ? 'Tải lên thất bại'
                    : uploadState === 'done'
                      ? 'Tải lên hoàn tất'
                      : `Đang tải · ${progress}%`}
                </Text>
              </View>
              <Text className="text-[12px] text-[#475569]">
                {uploadState === 'done' ? '142 / 142 MB' : `${uploadedMb} / 142 MB`}
              </Text>
            </View>
          </View>

          {/* Helper text (tapping while uploading simulates disconnect error per prototype 759:21711 -> 759:21722) */}
          <Pressable
            onPress={() => {
              if (uploadState === 'uploading') setUploadState('error');
            }}
          >
            <Text className="text-[12px] text-[#475569] leading-[18px]">
              {uploadState === 'error'
                ? 'Mất kết nối mạng. Kiểm tra kết nối rồi thử lại; tệp đã chọn vẫn được giữ.'
                : uploadState === 'done'
                  ? 'Video đã sẵn sàng và được lưu vào thư viện tài liệu học phần.'
                  : 'Còn khoảng 25 giây. Giữ màn hình này mở. (Chạm để mô phỏng mất mạng)'}
            </Text>
          </Pressable>
        </View>

        {/* Tên hiển thị */}
        <View className="gap-1.5">
          <Text className="text-[13px] font-semibold text-[#0f172a]">Tên hiển thị</Text>
          <View className="bg-white border border-[#e2e8f0] h-[48px] rounded-[12px] px-3 justify-center">
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              className="text-[14px] text-[#0f172a]"
            />
          </View>
        </View>

        {/* Phụ đề video */}
        <Pressable
          onPress={() => {
            setHasSubtitle((v) => !v);
            showToast(!hasSubtitle ? 'Đã gắn phụ đề Dao_ham.vi.srt.' : 'Đã gỡ phụ đề.', 'info');
          }}
          className="bg-white rounded-[12px] p-3.5 flex-row items-center gap-3"
        >
          <Globe size={22} color="#64748b" />
          <View className="flex-1 gap-0.5">
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              {hasSubtitle ? 'Dao_ham.vi.srt' : 'Thêm phụ đề'}
            </Text>
            <Text className="text-[12px] text-[#475569]">
              {hasSubtitle ? 'Tiếng Việt · Đã thêm' : 'Tùy chọn · Tệp SRT hoặc VTT'}
            </Text>
          </View>
          {hasSubtitle ? (
            <Check size={20} color={NetHocColors.success} />
          ) : (
            <Plus size={20} color="#64748b" />
          )}
        </Pressable>

        {uploadState === 'done' && (
          <Text className="text-[12px] text-[#475569]">
            Tệp được lưu một lần, có thể dùng lại cho nhiều học phần.
          </Text>
        )}
      </ScrollView>

      {/* Fixed Primary Action Pill */}
      <View className="bg-[#f8fafc] px-5 pt-3 pb-5">
        {uploadState === 'uploading' && (
          <View className="h-[52px] rounded-full bg-[#afafaf] items-center justify-center">
            <Text className="text-[14px] font-semibold text-[#484848]">Đang tải lên…</Text>
          </View>
        )}
        {uploadState === 'error' && (
          <Pressable
            onPress={() => {
              setUploadState('uploading');
              setProgress(64);
            }}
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
                  classId: classId || 'cls-ux01',
                  title: displayName.trim() || 'Định nghĩa đạo hàm',
                  type: type || 'video',
                },
              })
            }
            className="h-[52px] rounded-full bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">Dùng video này</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
