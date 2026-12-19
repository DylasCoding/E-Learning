import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { router } from 'expo-router';
import { Camera, Check, RotateCw, SwitchCamera, Trash2, Zap, ZapOff } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useAssignmentFlowStore, type CapturedPage } from '@/features/assignments';
import { useToastStore } from '@/store';

const MAX_PAGES = 10;

/**
 * F034 — Chụp ảnh bài làm (Camera chụp nhiều trang · Xem trước các trang · Xoay)
 */
export default function AssignmentCameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [mode, setMode] = useState<'camera' | 'preview'>('camera');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rotating, setRotating] = useState<number | null>(null);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [flash, setFlash] = useState<'off' | 'on'>('off');

  const capturedPages = useAssignmentFlowStore((s) => s.capturedPages);
  const addCapturedPage = useAssignmentFlowStore((s) => s.addCapturedPage);
  const replaceCapturedPage = useAssignmentFlowStore((s) => s.replaceCapturedPage);
  const removeCapturedPage = useAssignmentFlowStore((s) => s.removeCapturedPage);
  const showToast = useToastStore((s) => s.show);

  const handleCapture = async () => {
    if (!camera.current || !ready || busy) return;
    if (capturedPages.length >= MAX_PAGES) {
      showToast(`Mỗi bài nộp tối đa ${MAX_PAGES} ảnh`, 'warning');
      return;
    }
    setBusy(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.7 });
      const nextNum = capturedPages.length + 1;
      addCapturedPage({
        uri: photo.uri,
        width: photo.width,
        height: photo.height,
        name: `Trang_bai_lam_${nextNum}.jpg`,
      });
      showToast(`Đã chụp trang ${nextNum}`, 'success');
    } catch {
      showToast('Không chụp được ảnh, vui lòng thử lại', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRotate = async (index: number, page: CapturedPage) => {
    setRotating(index);
    try {
      const context = ImageManipulator.manipulate(page.uri);
      context.rotate(90);
      const rendered = await context.renderAsync();
      const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
      replaceCapturedPage(index, { ...page, uri: result.uri, width: result.width, height: result.height });
    } catch {
      showToast('Không xoay được ảnh', 'error');
    } finally {
      setRotating(null);
    }
  };

  const renderCamera = () => {
    if (!permission) {
      return (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={NetHocColors.white} />
        </View>
      );
    }
    if (!permission.granted) {
      return (
        <View className="flex-1 items-center justify-center gap-4 px-8">
          <Camera size={48} color={NetHocColors.primarySoft} />
          <Text className="text-center text-[15px] font-semibold text-white">
            Nét Học cần quyền dùng camera để chụp bài làm
          </Text>
          <Button
            label={permission.canAskAgain ? 'Cho phép dùng camera' : 'Mở Cài đặt'}
            onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
          />
        </View>
      );
    }
    return (
      <View className="flex-1 items-center justify-between px-6 py-6">
        <Badge label="Đặt trang giấy ngay ngắn trong khung" tone="primary" />

        <View className="my-4 w-full flex-1 overflow-hidden rounded-[20px] border-2 border-primary/70 bg-black">
          <CameraView
            ref={camera}
            style={{ flex: 1 }}
            facing={facing}
            flash={flash}
            onCameraReady={() => setReady(true)}
            onMountError={() => showToast('Không mở được camera', 'error')}
          />
        </View>

        <View className="w-full flex-row items-center justify-between">
          <Pressable
            onPress={() => setFlash((f) => (f === 'off' ? 'on' : 'off'))}
            hitSlop={8}
            className="h-12 w-12 items-center justify-center rounded-full bg-slate-800">
            {flash === 'on' ? (
              <Zap size={20} color={NetHocColors.white} />
            ) : (
              <ZapOff size={20} color={NetHocColors.white} />
            )}
          </Pressable>

          <Pressable
            onPress={handleCapture}
            disabled={!ready || busy}
            className="h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white bg-primary active:scale-95"
            style={{ opacity: ready ? 1 : 0.5 }}>
            {busy ? (
              <ActivityIndicator color={NetHocColors.white} />
            ) : (
              <Camera size={28} color={NetHocColors.white} />
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              setReady(false);
              setFacing((f) => (f === 'back' ? 'front' : 'back'));
            }}
            hitSlop={8}
            className="h-12 w-12 items-center justify-center rounded-full bg-slate-800">
            <SwitchCamera size={20} color={NetHocColors.white} />
          </Pressable>
        </View>

        {capturedPages.length > 0 ? (
          <View className="mt-4 w-full">
            <Button
              label={`Dùng ${capturedPages.length} trang đã chụp`}
              size="md"
              onPress={() => setMode('preview')}
            />
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <ScreenContainer className={mode === 'camera' ? 'bg-[#0f172a]' : 'bg-background'}>
      <AppHeader
        title={mode === 'camera' ? 'Chụp ảnh bài làm' : 'Xem trước các trang'}
        subtitle={`${capturedPages.length} trang đã chụp`}
        className={mode === 'camera' ? 'border-slate-800 bg-[#0f172a]' : undefined}
        rightSlot={
          capturedPages.length > 0 ? (
            <Pressable
              onPress={() => setMode((m) => (m === 'camera' ? 'preview' : 'camera'))}
              className="rounded-full bg-primary px-3 py-1.5">
              <Text className="text-[12px] font-semibold text-white">
                {mode === 'camera' ? `Xem (${capturedPages.length})` : 'Chụp thêm'}
              </Text>
            </Pressable>
          ) : null
        }
      />

      {mode === 'camera' ? (
        renderCamera()
      ) : (
        <View className="flex-1 justify-between px-5 pb-5 pt-4">
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
            {capturedPages.map((page, idx) => (
              <Card key={page.uri} className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[14px] font-bold text-ink-primary">
                    Trang {idx + 1} · {page.name}
                  </Text>
                  <Pressable onPress={() => removeCapturedPage(idx)} hitSlop={8}>
                    <Trash2 size={17} color={NetHocColors.error} />
                  </Pressable>
                </View>

                <View className="h-64 items-center justify-center overflow-hidden rounded-[12px] bg-slate-100">
                  {rotating === idx ? (
                    <ActivityIndicator color={NetHocColors.primary} />
                  ) : (
                    <Image
                      source={{ uri: page.uri }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="contain"
                    />
                  )}
                </View>

                <Pressable
                  onPress={() => handleRotate(idx, page)}
                  disabled={rotating !== null}
                  className="flex-row items-center justify-center gap-1.5 rounded-[10px] border border-border py-2">
                  <RotateCw size={15} color={NetHocColors.primary} />
                  <Text className="text-[12px] font-semibold text-ink-primary">Xoay 90°</Text>
                </Pressable>
              </Card>
            ))}
          </ScrollView>

          <Button
            label="Đính kèm vào bài làm"
            leftIcon={<Check size={18} color={NetHocColors.white} />}
            onPress={() => {
              showToast(`Đã đính kèm ${capturedPages.length} ảnh bài làm`, 'success');
              router.back();
            }}
          />
        </View>
      )}
    </ScreenContainer>
  );
}
