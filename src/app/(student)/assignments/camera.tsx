import { EssayCamera } from '@/features/assignments/EssayCamera';
import { useAssignmentFlowStore } from '@/features/assignments';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { Camera, Check, Crop, RotateCw, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

/**
 * F034 — Chụp ảnh bài làm (Camera chụp nhiều trang · Xem trước các trang · Cắt và xoay)
 */
export default function AssignmentCameraScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <EssayCamera />;
}
function DemoScreen() {
  const [mode, setMode] = useState<'camera' | 'preview'>('camera');
  const [rotation, setRotation] = useState(0);

  const capturedPages = useAssignmentFlowStore((s) => s.capturedPages);
  const addCapturedPage = useAssignmentFlowStore((s) => s.addCapturedPage);
  const removeCapturedPage = useAssignmentFlowStore((s) => s.removeCapturedPage);
  const showToast = useToastStore((s) => s.show);

  const handleCapture = () => {
    const nextNum = capturedPages.length + 1;
    addCapturedPage(`Trang_bai_lam_${nextNum}.jpg (1,1 MB)`);
    showToast(`Đã chụp trang ${nextNum}`, 'success');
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
        <View className="flex-1 items-center justify-between px-6 py-8">
          <Badge label="Chế độ chụp nhiều trang tự động căn lề" tone="primary" />

          <View className="h-[340px] w-full items-center justify-center rounded-[20px] border-2 border-dashed border-primary/70 bg-slate-900">
            <Camera size={56} color={NetHocColors.primarySoft} />
            <Text className="mt-4 text-[14px] font-medium text-slate-300">
              Đặt trang giấy làm bài ngay ngắn trong khung
            </Text>
          </View>

          <View className="w-full items-center gap-4">
            <Pressable
              onPress={handleCapture}
              className="h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white bg-primary active:scale-95">
              <Camera size={28} color={NetHocColors.white} />
            </Pressable>

            {capturedPages.length > 0 ? (
              <Button
                label={`Dùng ${capturedPages.length} trang đã chụp`}
                size="md"
                onPress={() => setMode('preview')}
              />
            ) : null}
          </View>
        </View>
      ) : (
        <View className="flex-1 justify-between px-5 pb-5 pt-4">
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
            {capturedPages.map((page, idx) => (
              <Card key={`${page}-${idx}`} className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[14px] font-bold text-ink-primary">
                    Trang {idx + 1} · {page}
                  </Text>
                  <Pressable onPress={() => removeCapturedPage(idx)} hitSlop={8}>
                    <Trash2 size={17} color={NetHocColors.error} />
                  </Pressable>
                </View>

                <View className="h-36 items-center justify-center rounded-[12px] bg-primary-soft/50">
                  <Text
                    className="text-[13px] font-semibold text-primary"
                    style={{ transform: [{ rotate: `${rotation}deg` }] }}>
                    Bản xem trước trang {idx + 1} ({rotation}°)
                  </Text>
                </View>

                <View className="flex-row gap-2.5">
                  <Pressable
                    onPress={() => showToast('Đã tự động cắt viền trang giấy', 'success')}
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-[10px] border border-border py-2">
                    <Crop size={15} color={NetHocColors.primary} />
                    <Text className="text-[12px] font-semibold text-ink-primary">Cắt lề</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setRotation((r) => (r + 90) % 360)}
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-[10px] border border-border py-2">
                    <RotateCw size={15} color={NetHocColors.primary} />
                    <Text className="text-[12px] font-semibold text-ink-primary">Xoay 90°</Text>
                  </Pressable>
                </View>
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
