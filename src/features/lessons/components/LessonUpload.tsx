import { useMutation } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import * as Picker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, CheckCircle2, CircleAlert, Globe, Plus, Upload, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Result } from '@/components/layout/Resource';
import { Button, TextField } from '@/components/ui';
import { DOCX, type Meta } from '@/components/ui/Attachments';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES as R } from '@/constants/routes';
import type { Lesson } from '@/features/classes/components/Content';
import { useClass } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { errorMessage, keys, queryClient } from '@/services/api/query';
import { uploadAttachment } from '@/services/storage/upload';
import { useAuthStore } from '@/store/useAuthStore';

const mp4 = 'video/mp4',
  pdf = 'application/pdf';
type Choice = { asset: Picker.DocumentPickerAsset; type: string; requestId: string };
const mb = (size: number) => (size / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 });

export function LessonUpload() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useResource<Lesson>('/lessons/' + id, !!id, undefined, true);
  return (
    <ScreenContainer bottomSafeArea>
      <View className="h-14 flex-row items-center gap-3 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          hitSlop={10}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace(R.LECTURER_LESSONS.MANAGE)
          }
        >
          <Image
            source={require('@/assets/figma/class-back.svg')}
            style={{ width: 24, height: 24 }}
          />
        </Pressable>
        <Text className="text-[14px] font-semibold text-ink-primary">Tải lên nội dung</Text>
      </View>
      {id ? (
        <Result query={detail}>{(lesson) => <UploadForm key={id} lesson={lesson} />}</Result>
      ) : (
        <Text>Chọn bài giảng trước khi tải lên.</Text>
      )}
    </ScreenContainer>
  );
}
function UploadForm({ lesson }: { lesson: Lesson }) {
  const { id, chapter } = lesson;
  const course = useClass(chapter.classId);
  const files = useResource<Meta[]>('/files/lesson/' + id + '/list');
  const [name, setName] = useState(lesson.title);
  const [drive, setDrive] = useState(false);
  const [choice, choose] = useState<Choice>();
  const [progress, setProgress] = useState(0);
  const [warning, warn] = useState('');
  const owner = useAuthStore((s) => s.user?.id);
  const active = useRef<XMLHttpRequest | null>(null);
  const cancelled = useRef(false);
  const [stopped, stop] = useState(false);
  const [remaining, estimate] = useState<number>();
  useEffect(
    () => () => {
      cancelled.current = true;
      active.current?.abort();
    },
    [],
  );
  const upload = useMutation({
    mutationFn: async ({ asset, type, requestId }: Choice) => {
      cancelled.current = false;
      stop(false);
      setProgress(0);
      estimate(undefined);
      const started = Date.now();
      const form = new FormData();
      if (asset.file)
        form.append(
          'file',
          asset.file.type === type ? asset.file : asset.file.slice(0, asset.file.size, type),
          asset.name,
        );
      else form.append('file', { uri: asset.uri, type, name: asset.name } as unknown as Blob);
      return uploadAttachment(
        { kind: 'lesson', resourceId: id, requestId },
        form,
        useAuthStore.getState,
        (xhr) => {
          if (cancelled.current) throw Error();
          active.current = xhr;
        },
        (p) => {
          setProgress(Math.min(99, p));
          if (p > 0) estimate(Math.ceil((((Date.now() - started) / 1000) * (100 - p)) / p));
        },
        true,
      );
    },
    onSuccess: async () => {
      if (owner && useAuthStore.getState().user?.id === owner) {
        await queryClient.invalidateQueries({ queryKey: keys.account(owner) });
        setProgress(100);
      }
    },
    onSettled: () => {
      active.current = null;
    },
  });
  const current = files.data?.find((f) =>
    choice
      ? f.id === upload.data
      : f.mime === (lesson.kind === 'video' ? mp4 : lesson.kind === 'pdf' ? pdf : DOCX),
  );
  const type = choice?.type ?? current?.mime;
  const size = choice?.asset.size ?? current?.size ?? 0;
  const video = type === mp4;
  const pending = upload.isPending;
  const failed = upload.isError;
  const ready = !!current && !failed && !pending;
  const label = choice?.asset.name ?? current?.filename ?? name;
  const caption = useWrite('/files/' + current?.id + '/captions', undefined, 'patch');
  const publish = () =>
    router.replace({
      pathname: R.LECTURER_LESSONS.PUBLISH,
      params: { id, classId: chapter.classId },
    });
  const update = useWrite('/lessons/' + id, publish, 'patch');
  const busy = pending || caption.isPending || update.isPending;
  const locked = busy || course.data?.archived !== false;
  async function pick() {
    warn('');
    try {
      const result = await Picker.getDocumentAsync({
        type: [mp4, pdf, DOCX],
        copyToCacheDirectory: true,
        base64: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const type = asset.name.toLowerCase().endsWith('.docx') ? DOCX : asset.mimeType;
      if (!type || ![mp4, pdf, DOCX].includes(type) || !asset.size || asset.size > 500 * 1048576)
        return warn('Chọn tệp MP4, PDF hoặc DOCX tối đa 500 MB.');
      if (type === DOCX && asset.size > 32 * 1048576)
        return warn('Tài liệu Word vượt giới hạn giải nén an toàn 32 MB.');
      const next = { asset, type, requestId: randomUUID() };
      choose(next);
      caption.reset();
      upload.mutate(next);
    } catch {
      warn('Không thể mở tệp. Kiểm tra quyền truy cập rồi thử lại.');
    }
  }
  async function pickCaption() {
    warn('');
    try {
      const result = await Picker.getDocumentAsync({ copyToCacheDirectory: true, base64: false });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!/\.(vtt|srt)$/i.test(asset.name) || !asset.size || asset.size > 90000)
        return warn('Chọn tệp SRT hoặc VTT tối đa 90 KB.');
      const content = asset.file ? await asset.file.text() : await new File(asset.uri).text();
      caption.mutate({ filename: asset.name, content });
    } catch {
      warn('Không đọc được phụ đề. Vui lòng thử lại.');
    }
  }
  function next() {
    if (failed && choice) return upload.mutate(choice);
    if (!ready) return;
    const kind = video ? 'video' : type === pdf ? 'pdf' : 'reading';
    if (name.trim() === lesson.title && kind === lesson.kind) publish();
    else update.mutate({ title: name.trim(), kind, expectedUpdatedAt: lesson.updatedAt });
  }
  const percent = ready ? 100 : progress;
  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 16 }}
      >
        <Text className="text-[24px] font-bold leading-[30px] text-ink-primary">
          Thêm nội dung bài giảng
        </Text>
        <Result query={course}>
          {(cls) => (
            <Text className="font-sans text-[14px] leading-5 text-ink-secondary">
              {lesson.title} · {cls.name}
            </Text>
          )}
        </Result>
        <View className="flex-row gap-2.5">
          {['Từ thiết bị', 'Google Drive'].map((source, i) => (
            <View className="flex-1" key={source}>
              <Button
                variant="outline"
                size="md"
                label={source}
                disabled={locked}
                style={{ borderRadius: 24, paddingHorizontal: 2, opacity: 1 }}
                onPress={() => (i === 0 ? void pick() : setDrive(true))}
              />
            </View>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={locked}
          onPress={pick}
          className="min-h-[107px] gap-2 items-center justify-center rounded-[12px] bg-primary-soft"
        >
          <Upload size={22} color="#afafaf" />
          <Text className="text-[14px] font-semibold leading-[18px] text-primary">
            Chọn video hoặc tài liệu
          </Text>
          <Text className="text-[12px] font-sans leading-[17px] text-ink-secondary">
            MP4, PDF, DOCX · Tối đa 500 MB
          </Text>
        </Pressable>
        {!!files.error && <Result query={files}>{() => null}</Result>}
        {(choice || current) && (
          <View
            className={
              'gap-3.5 rounded-[20px] p-4 ' +
              (failed ? 'bg-danger-soft' : ready ? 'bg-success-soft' : 'bg-white')
            }
          >
            <View className="flex-row items-center gap-3">
              {failed ? (
                <CircleAlert size={20} color="#afafaf" />
              ) : ready ? (
                <CheckCircle2 color="white" size={22} fill="#afafaf" />
              ) : (
                <Image
                  source={require('@/assets/figma/icon-video-gray.svg')}
                  style={{ width: 22, height: 22 }}
                />
              )}
              <View className="flex-1 gap-1">
                <Text
                  numberOfLines={1}
                  className="text-[14px] leading-[18px] font-semibold text-ink-primary"
                >
                  {label}
                </Text>
                <Text className="text-[12px] font-sans leading-[17px] text-ink-secondary">
                  {mb(size)} MB · {video ? 'Video' : type === pdf ? 'PDF' : 'DOCX'}
                  {current?.durationSeconds
                    ? ' ' + Math.ceil(current.durationSeconds / 60) + ' phút'
                    : ''}
                </Text>
              </View>
              {pending ? (
                <Pressable
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Hủy tải lên"
                  onPress={() => {
                    stop(true);
                    cancelled.current = true;
                    active.current?.abort();
                  }}
                >
                  <X color="#afafaf" size={22} />
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Chọn tệp khác"
                  hitSlop={10}
                  onPress={pick}
                  disabled={locked}
                >
                  <Image
                    source={require('@/assets/figma/icon-more-vertical.svg')}
                    contentFit="contain"
                    style={{ width: 20, height: 20 }}
                  />
                </Pressable>
              )}
            </View>
            <View className="gap-2.5">
              <View
                className="h-1.5 overflow-hidden rounded-full bg-slate-100"
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: percent }}
              >
                <View
                  style={{ width: (percent + '%') as `${number}%` }}
                  className={
                    'h-full rounded-full ' +
                    (failed ? 'bg-danger' : ready ? 'bg-success' : 'bg-primary')
                  }
                />
              </View>
              <View className="flex-row items-center justify-between">
                <Text
                  className={
                    'text-[12px] leading-[17px] font-semibold ' +
                    (failed
                      ? 'py-1 px-2 text-danger'
                      : ready
                        ? 'py-1 px-2 text-success'
                        : 'rounded-full bg-primary-soft px-2 py-1 text-primary')
                  }
                >
                  {failed
                    ? 'Tải lên thất bại'
                    : ready
                      ? 'Tải lên hoàn tất'
                      : 'Đang tải · ' + percent + '%'}
                </Text>
                <Text className="text-[12px] font-sans text-ink-secondary">
                  {mb((size * percent) / 100)} / {mb(size)} MB
                </Text>
              </View>
            </View>
            <Text className="text-[12px] leading-[17px] font-sans text-ink-secondary">
              {failed
                ? stopped
                  ? 'Đã hủy tải lên.'
                  : upload.error?.message === 'Upload interrupted'
                    ? 'Mất kết nối mạng. Kiểm tra kết nối rồi thử lại, tệp đã chọn vẫn được giữ.'
                    : 'Kiểm tra quyền truy cập, kích thước và định dạng tệp rồi thử lại.'
                : ready
                  ? (video ? 'Video' : 'Tài liệu') +
                    ' đã sẵn sàng và được lưu vào thư viện tài liệu học phần.'
                  : remaining
                    ? 'Còn khoảng ' + remaining + ' giây. Giữ màn hình này mở.'
                    : 'Giữ màn hình này trong khi tải tệp.'}
            </Text>
          </View>
        )}
        <TextField label="Tên hiển thị" maxLength={160} value={name} onChangeText={setName} />
        {video && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm phụ đề"
            disabled={locked || !ready}
            onPress={pickCaption}
            className="min-h-[67px] flex-row items-center gap-3 rounded-[12px] bg-white px-4"
          >
            <Globe color="#afafaf" size={22} />
            <View className="flex-1 gap-1">
              <Text
                numberOfLines={1}
                className="text-[14px] leading-[18px] font-semibold text-ink-primary"
              >
                {current?.captionName || 'Thêm phụ đề'}
              </Text>
              <Text className="text-[12px] leading-[17px] font-sans text-ink-secondary">
                {current?.captionName
                  ? (/\.vi\.(srt|vtt)$/i.test(current.captionName) ? 'Tiếng Việt · ' : '') +
                    'Đã thêm'
                  : 'Tùy chọn · Tệp SRT hoặc VTT'}
              </Text>
            </View>
            {current?.captionName ? (
              <Check size={22} color="#afafaf" />
            ) : (
              <Plus size={22} color="#afafaf" />
            )}
          </Pressable>
        )}
        {!!warning && (
          <Text accessibilityRole="alert" className="text-danger">
            {warning}
          </Text>
        )}
        {!!(caption.error || update.error) && (
          <Text accessibilityRole="alert" className="text-danger">
            {errorMessage(caption.error || update.error)}
          </Text>
        )}
      </ScrollView>
      <View className="px-5 pt-3 pb-[44px]">
        <Button
          disabled={locked || (!failed && (!ready || !name.trim()))}
          style={{
            borderRadius: 26,
            ...(pending ? { backgroundColor: '#afafaf', opacity: 1 } : {}),
          }}
          textClassName={pending ? 'text-[#475569]' : undefined}
          onPress={next}
          label={
            failed
              ? 'Thử tải lại'
              : pending
                ? 'Đang tải lên...'
                : video
                  ? 'Dùng video này'
                  : 'Dùng tài liệu này'
          }
        />
      </View>
      <BottomSheet title="Google Drive" visible={drive} onClose={() => setDrive(false)}>
        <View className="gap-4">
          <Text className="text-ink-secondary">
            {Platform.OS === 'web'
              ? 'Tải tệp từ Google Drive về thiết bị hoặc chọn thư mục Drive đã đồng bộ.'
              : 'Chọn Google Drive trong ứng dụng Tệp. Nếu chưa thấy Drive, hãy bật nhà cung cấp này hoặc tải tệp về thiết bị.'}
          </Text>
          <Button
            label="Chọn tệp"
            onPress={() => {
              setDrive(false);
              void pick();
            }}
          />
        </View>
      </BottomSheet>
    </>
  );
}
