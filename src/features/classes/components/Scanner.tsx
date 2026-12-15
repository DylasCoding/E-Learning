import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { QrCode } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ClassHeader } from './StudentBoard';
import { ROUTES } from '@/constants/routes';

function manual() {
  router.dismissTo(ROUTES.STUDENT_CLASS.JOIN);
}

function CameraFrame() {
  const [permission, request] = useCameraPermissions();
  const [problem, setProblem] = useState('');
  const handled = useRef(false);

  return (
    <>
      <View className="h-[490px] items-center justify-center overflow-hidden rounded-[16px] bg-[#595959]">
        {permission?.granted ? (
          <CameraView
            style={{ width: '100%', height: '100%' }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onMountError={() => setProblem('Không thể mở camera. Hãy nhập mã thủ công.')}
            onBarcodeScanned={({ data }) => {
              if (handled.current) return;
              if (!/^[A-Z0-9]{6,12}$/.test(data)) {
                setProblem('Mã QR không hợp lệ. Hãy quét mã lớp do giảng viên chia sẻ.');
                return;
              }
              handled.current = true;
              router.dismissTo({ pathname: ROUTES.STUDENT_CLASS.JOIN, params: { code: data } });
            }}
          />
        ) : (
          <QrCode size={150} color="#ffffff" strokeWidth={1.5} />
        )}
        <View className="absolute bottom-4 left-4 right-4 gap-2">
          {problem || permission?.status === 'denied' ? (
            <Text
              accessibilityRole="alert"
              className="rounded-lg bg-surface p-3 text-[12px] text-danger"
            >
              {problem || 'Không có quyền camera. Kiểm tra quyền trong cài đặt.'}
            </Text>
          ) : null}
          {!permission?.granted && permission?.canAskAgain !== false && (
            <Button
              label="Cho phép sử dụng camera"
              size="md"
              onPress={() =>
                void request().catch(() => setProblem('Không thể yêu cầu quyền camera.'))
              }
            />
          )}
        </View>
      </View>
    </>
  );
}

export function Scanner() {
  return (
    <ScreenContainer bottomSafeArea>
      <ClassHeader title="Quét mã QR lớp học" />
      <ScrollView
        contentContainerStyle={{
          gap: 20,
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 20,
        }}
      >
        <View className="min-h-[86px] gap-[5px] rounded-[12px] bg-primary-soft p-[14px]">
          <Text className="text-[14px] font-semibold leading-[19px] text-ink-primary">
            Đưa mã QR vào giữa khung
          </Text>
          <Text className="text-[12px] leading-[17px] text-ink-secondary">
            Mã QR do giảng viên chia sẻ trong lớp hoặc qua tin nhắn.
          </Text>
        </View>
        {Platform.OS === 'web' ? (
          <View className="h-[490px] items-center justify-center rounded-[16px] bg-[#595959]">
            <View className="h-[398px] w-[80%] items-center justify-center gap-4 rounded-lg bg-[#636363]">
              <View className="h-[200px] w-[200px] items-center justify-center rounded-xl bg-white">
                <Image
                  source={require('@/assets/figma/join-qr-guide.svg')}
                  style={{ width: 168, height: 168 }}
                />
              </View>
              <Text className="text-[12px] text-white">Nhập mã lớp trên trình duyệt</Text>
            </View>
          </View>
        ) : (
          <CameraFrame />
        )}
      </ScrollView>
      <View style={{ paddingBottom: Platform.OS === 'web' ? 44 : 16 }} className="px-5 pt-4">
        <Button label="Nhập mã thủ công" textClassName="font-normal" onPress={manual} />
      </View>
    </ScreenContainer>
  );
}
