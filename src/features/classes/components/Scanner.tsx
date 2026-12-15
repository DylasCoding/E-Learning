import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { QrCode } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';

function manual() {
  router.replace(ROUTES.STUDENT_CLASS.JOIN);
}

function CameraFrame() {
  const [permission, request] = useCameraPermissions();
  const [problem, setProblem] = useState('');
  const handled = useRef(false);

  return (
    <>
      <View className="h-64 w-64 items-center justify-center overflow-hidden rounded-[24px] border-2 border-primary bg-slate-900/70">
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
              router.replace({ pathname: ROUTES.STUDENT_CLASS.JOIN, params: { code: data } });
            }}
          />
        ) : (
          <QrCode size={96} color={NetHocColors.primarySoft} strokeWidth={1.5} />
        )}
      </View>
      <Card className="w-full gap-2.5 border-slate-800 bg-slate-900">
        {problem || permission?.status === 'denied' ? (
          <Text accessibilityRole="alert" className="text-[12px] text-slate-300">
            {problem || 'Không có quyền camera. Kiểm tra quyền trong cài đặt.'}
          </Text>
        ) : null}
        {!permission?.granted && permission?.canAskAgain !== false && (
          <Button
            label="Cho phép sử dụng camera"
            size="md"
            onPress={() => void request().catch(() => setProblem('Không thể yêu cầu quyền camera.'))}
          />
        )}
        <Button label="Nhập mã thủ công" variant="secondary" size="md" onPress={manual} />
      </Card>
    </>
  );
}

export function Scanner() {
  return (
    <ScreenContainer className="bg-[#0f172a]">
      <AppHeader title="Quét mã QR lớp học" className="border-slate-800 bg-slate-800" titleClassName="text-white" />
      <View className="flex-1 items-center justify-between px-6 py-8">
        <Text className="text-center text-[14px] leading-[21px] text-slate-300">
          Đưa mã QR do giảng viên chiếu trên màn hình vào khung vuông bên dưới.
        </Text>
        {Platform.OS === 'web' ? (
          <>
            <View className="h-64 w-64 items-center justify-center rounded-[24px] border-2 border-primary bg-slate-900/70">
              <QrCode size={96} color={NetHocColors.primarySoft} strokeWidth={1.5} />
              <Text className="mt-4 text-[12px] text-slate-300">Nhập mã lớp trên trình duyệt</Text>
            </View>
            <Card className="w-full border-slate-800 bg-slate-900">
              <Button label="Nhập mã thủ công" variant="secondary" size="md" onPress={manual} />
            </Card>
          </>
        ) : <CameraFrame />}
      </View>
    </ScreenContainer>
  );
}
