import { CameraView, useCameraPermissions } from 'expo-camera';
import { ImageManipulator, SaveFormat, type ImageResult } from 'expo-image-manipulator';
import { Image } from 'expo-image';
import { File } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { Crop, RotateCw, Trash2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { Button, Card } from '@/components/ui';
import { Hint, Result } from '@/components/layout/Resource';
import { useAuthStore } from '@/store/useAuthStore';
import { uploadAttachment } from '@/services/storage/upload';
import { keys, queryClient } from '@/services/api/query';
import { useResource } from '@/services/api/resources';

type Page = ImageResult & { requestId: string };
export function EssayCamera() {
  const { id, draftId } = useLocalSearchParams<{ id: string; draftId: string }>();
  const owner = useAuthStore((s) => s.user?.id);
  const path = '/assignments/' + id;
  const work = useResource<{ draft?: { id: string; files: unknown[] } }>(path, !!id);
  const [permission, request] = useCameraPermissions();
  const focused = useIsFocused();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [preview, review] = useState(false);
  const [pages, setPages] = useState<Page[]>([]);
  const [error, warn] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const temp = useRef(new Set<string>());
  useEffect(() => {
    const files = temp.current;
    return () => {
      for (const uri of files) {
        if (Platform.OS === 'web') {
          if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
        } else {
          const file = new File(uri);
          if (file.exists) file.delete();
        }
      }
    };
  }, []);
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    warn('');
    try {
      await action();
    } catch {
      warn('Không thể xử lý trang. Kiểm tra kết nối, quyền máy ảnh và thử lại.');
    } finally {
      setBusy(false);
      setProgress('');
    }
  };
  const take = () =>
    run(async () => {
      if (!camera.current || !ready) return;
      const shot = await camera.current.takePictureAsync({ quality: 0.86, imageType: 'jpg' });
      if (shot.width < 100 || shot.height < 100) {
        warn('Máy ảnh chưa sẵn sàng. Hãy thử chụp lại.');
        return;
      }
      temp.current.add(shot.uri);
      setPages((prev) => [...prev, { ...shot, requestId: randomUUID() }]);
    });
  const change = (photo: Page, rotate: boolean) =>
    run(async () => {
      const context = ImageManipulator.manipulate(photo.uri);
      if (rotate) context.rotate(90);
      else {
        const x = Math.floor(photo.width * 0.05),
          y = Math.floor(photo.height * 0.05);
        context.crop({
          originX: x,
          originY: y,
          width: photo.width - 2 * x,
          height: photo.height - 2 * y,
        });
      }
      const image = await context.renderAsync();
      const result = await image.saveAsync({ compress: 0.86, format: SaveFormat.JPEG });
      temp.current.add(result.uri);
      setPages((prev) =>
        prev.map((p) => (p === photo ? { ...result, requestId: randomUUID() } : p)),
      );
    });
  const attach = () =>
    run(async () => {
      for (const [i, p] of pages.entries()) {
        const form = new FormData();
        const name = 'Trang_' + (i + 1) + '.jpg';
        if (Platform.OS === 'web') {
          const blob = await (await fetch(p.uri)).blob();
          form.append('file', blob, name);
        } else form.append('file', { uri: p.uri, name, type: 'image/jpeg' } as unknown as Blob);
        if (!owner || useAuthStore.getState().user?.id !== owner) throw Error();
        await uploadAttachment(
          { kind: 'essayDraft', resourceId: draftId, requestId: p.requestId },
          form,
          useAuthStore.getState,
          undefined,
          (n) => setProgress('Trang ' + (i + 1) + ' · ' + n + '%'),
        );
        setPages((prev) => prev.filter((page) => page.requestId !== p.requestId));
        await queryClient.invalidateQueries({ queryKey: [...keys.account(owner), path] });
      }
      if (owner && useAuthStore.getState().user?.id === owner) router.back();
    });
  const back = () => {
    if (busy) return;
    if (preview) {
      setReady(false);
      review(false);
    } else router.back();
  };
  const limit = 10 - (work.data?.draft?.files.length ?? 0);
  return (
    <ScreenContainer bottomSafeArea>
      <ClassHeader title={preview ? 'Xem trước các trang' : 'Chụp ảnh bài làm'} back={back} />
      <View
        className="flex-1 gap-4 px-5 pt-4"
        style={{ paddingBottom: Platform.OS === 'web' ? 48 : 16 }}
      >
        {!!error && (
          <Text accessibilityRole="alert" className="text-danger">
            {error}
          </Text>
        )}
        {!!progress && <Hint>{progress}</Hint>}
        {!id || !draftId ? (
          <Hint>Hãy mở máy ảnh từ bản nháp của bạn.</Hint>
        ) : (
          <Result query={work}>
            {({ draft }) => {
              if (!draft || draft.id !== draftId)
                return <Hint>Không tìm thấy bản nháp của bạn.</Hint>;
              if (preview)
                return (
                  <>
                    <ScrollView contentContainerStyle={{ gap: 16 }}>
                      {pages.map((p, i) => (
                        <Card key={p.requestId} className="gap-3">
                          <View className="flex-row justify-between">
                            <Text className="font-semibold text-ink-primary">Trang {i + 1}</Text>
                            <Pressable
                              accessibilityRole="button"
                              disabled={busy}
                              hitSlop={12}
                              accessibilityLabel={'Xóa trang ' + (i + 1)}
                              onPress={() => setPages((list) => list.filter((page) => page !== p))}
                            >
                              <Trash2 size={18} color="#dc2626" />
                            </Pressable>
                          </View>
                          <Image
                            source={{ uri: p.uri }}
                            contentFit="contain"
                            cachePolicy="none"
                            style={{ height: 212, width: '100%' }}
                          />
                          <View className="flex-row gap-3">
                            <View className="flex-1">
                              <Button
                                variant="outline"
                                size="sm"
                                label="Cắt lề 5%"
                                leftIcon={<Crop size={14} />}
                                disabled={busy}
                                onPress={() => change(p, false)}
                              />
                            </View>
                            <View className="flex-1">
                              <Button
                                variant="outline"
                                size="sm"
                                label="Xoay 90°"
                                leftIcon={<RotateCw size={14} />}
                                disabled={busy}
                                onPress={() => change(p, true)}
                              />
                            </View>
                          </View>
                        </Card>
                      ))}
                    </ScrollView>
                    <Button
                      label="Chụp thêm"
                      disabled={busy || pages.length >= limit}
                      variant="outline"
                      onPress={back}
                    />
                    <Button
                      label={'Dùng ' + pages.length + ' trang đã chụp'}
                      disabled={!pages.length}
                      loading={busy}
                      onPress={attach}
                    />
                  </>
                );
              if (!permission?.granted)
                return (
                  <>
                    <Hint>Cho phép dùng máy ảnh để chụp từng trang bài làm.</Hint>
                    <Button
                      label="Cho phép máy ảnh"
                      onPress={() =>
                        run(async () => {
                          const result = await request();
                          if (!result.granted)
                            warn(
                              'Không có quyền máy ảnh. Hãy cấp quyền trong cài đặt hoặc quay lại để chọn tệp.',
                            );
                        })
                      }
                    />
                    {Platform.OS !== 'web' && permission && !permission.canAskAgain && (
                      <Button
                        variant="outline"
                        label="Mở cài đặt"
                        onPress={() => Linking.openSettings()}
                      />
                    )}
                  </>
                );
              return (
                <>
                  <View className="flex-1 overflow-hidden rounded-[20px] bg-[#0f172a]">
                    {focused && (
                      <CameraView
                        ref={camera}
                        facing="back"
                        style={{ flex: 1 }}
                        onCameraReady={() => setReady(true)}
                        onMountError={() =>
                          warn('Không mở được máy ảnh. Vui lòng thử lại hoặc chọn tệp.')
                        }
                      />
                    )}
                    <View
                      pointerEvents="none"
                      className="absolute inset-9 rounded-xl border border-white/75"
                    />
                  </View>
                  <View className="h-28 items-center justify-center">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Chụp trang"
                      disabled={!ready || busy || pages.length >= limit}
                      onPress={take}
                      className="h-[68px] w-[68px] rounded-full border-[5px] border-primary bg-white shadow-md disabled:opacity-50"
                    />
                  </View>
                  <Button
                    label={'Xem ' + pages.length + ' trang đã chụp →'}
                    disabled={busy || !pages.length}
                    onPress={() => review(true)}
                  />
                </>
              );
            }}
          </Result>
        )}
      </View>
    </ScreenContainer>
  );
}
