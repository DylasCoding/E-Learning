import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import type { Meta } from '@/components/ui/Attachments';
import { Badge, Button } from '@/components/ui';
import { CircleAlert } from 'lucide-react-native';
import { useLessonMedia } from '../useLessonMedia';
import PdfPage from './PdfPage';

export function PdfDocument({
  file,
  author,
  course,
  lesson,
  onBack,
  onFailure,
  title,
}: {
  file: Meta;
  title: string;
  author?: string;
  course?: string;
  lesson: string;
  onBack: () => void;
  onFailure?: (failed: boolean) => void;
}) {
  const { media, error, retry } = useLessonMedia(file.id);
  const [failed, fail] = useState(false);
  useEffect(() => {
    onFailure?.(error || failed);
    return () => onFailure?.(false);
  }, [error, failed, onFailure]);
  const [pages, setPages] = useState(0);
  const [page, select] = useState(1);
  const [zoom, resize] = useState(100);
  const [ready, rendered] = useState(0);
  const readBytes = async () => {
    if (!media?.token || Platform.OS === 'web') throw Error();
    const response = await fetch(media.uri, {
      headers: { Authorization: 'Bearer ' + media.token },
    });
    if (!response.ok) throw Error();
    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(Error());
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.readAsDataURL(blob);
    });
  };
  return (
    <>
      <Text className="text-[22px] font-semibold leading-[30px] text-ink-primary">
        {file.filename || title.replace(/\.pdf$/i, '') + '.pdf'}
      </Text>
      <Text className="font-sans text-[12px] leading-[17px] text-ink-secondary">
        {file.size >= 1048576
          ? (file.size / 1048576).toFixed(1).replace('.', ',') + ' MB'
          : Math.ceil(file.size / 1024) + ' KB'}
        {author && ' · GV ' + author}
      </Text>
      {error || failed ? (
        <>
          <Text className="font-sans text-[12px] leading-[17px] text-ink-secondary">
            {lesson}
            {course ? '\n' + course : ''}
          </Text>
          <View className="min-h-[380px] gap-5 justify-center rounded-[12px] border border-border bg-white p-6">
            <View className="self-center h-[72px] w-[72px] items-center justify-center rounded-full bg-danger-soft">
              <CircleAlert size={40} color="#b91c1c" />
            </View>
            <Text className="text-center text-[18px] leading-[22px] font-semibold text-ink-primary">
              Không thể tải tài liệu PDF
            </Text>
            <Text className="font-sans text-[14px] leading-5 text-ink-secondary">
              Đã xảy ra lỗi khi tải tài liệu. Kiểm tra kết nối mạng rồi thử lại.
            </Text>
            <View className="self-center rounded-full bg-danger-soft px-3 py-1.5">
              <Text className="text-[12px] leading-[17px] font-semibold text-danger">
                Chưa tải được
              </Text>
            </View>
          </View>
          <Text className="font-sans text-[12px] leading-[17px] text-ink-secondary">
            Bạn có thể quay lại bài học mà không mất tiến độ đã học.
          </Text>
          <View className="gap-2.5 -mt-1">
            <Button
              size="lg"
              label="Thử tải lại"
              onPress={() => {
                fail(false);
                select(1);
                setPages(0);
                rendered(0);
                retry();
              }}
            />
            <Button size="lg" label="Quay lại bài học" variant="outline" onPress={onBack} />
          </View>
        </>
      ) : (
        <>
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Badge label={pages ? 'Trang ' + page + ' / ' + pages : 'Đang tải…'} tone="primary" />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thu nhỏ"
              hitSlop={10}
              disabled={zoom <= 50}
              onPress={() => resize(zoom - 25)}
            >
              <Text className="text-primary">−</Text>
            </Pressable>
            <Text className="text-[12px] text-primary">{zoom}%</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Phóng to"
              hitSlop={10}
              disabled={zoom >= 200}
              onPress={() => resize(zoom + 25)}
            >
              <Text className="text-primary">+</Text>
            </Pressable>
          </View>
          <View className="h-[532px] overflow-hidden border border-border bg-surface">
            {media && (
              <PdfPage
                uri={Platform.OS === 'web' ? media.uri : ''}
                dom={{ style: { height: 530 } }}
                page={page}
                zoom={zoom}
                readBytes={readBytes}
                onReady={async (count) => {
                  setPages(count);
                  rendered(page);
                }}
                onError={async () => fail(true)}
              />
            )}
            {ready !== page && (
              <View className="absolute inset-0 items-center justify-center bg-surface">
                <ActivityIndicator />
              </View>
            )}
          </View>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                label="← Trang trước"
                variant="outline"
                disabled={page === 1 || ready !== page}
                onPress={() => select(page - 1)}
              />
            </View>
            <View className="flex-1">
              <Button
                label="Trang sau →"
                variant="outline"
                disabled={page >= pages || ready !== page}
                onPress={() => select(page + 1)}
              />
            </View>
          </View>
        </>
      )}
    </>
  );
}
