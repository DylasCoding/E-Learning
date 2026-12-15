import { CameraView, useCameraPermissions } from 'expo-camera';
import { Platform } from 'react-native';
import { useState } from 'react';
import { Button } from '@/components/ui';
import { Page, Hint, go } from '@/components/layout/Resource';
import { ROUTES } from '@/constants/routes';

export function Scanner() {
  const [permission, request] = useCameraPermissions();
  const [error, set] = useState(false);
  return (
    <Page title="Quét mã lớp">
      {Platform.OS !== 'web' &&
        (permission?.granted ? (
          <CameraView
            style={{ width: '100%', aspectRatio: 1 }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onMountError={() => set(true)}
            onBarcodeScanned={({ data }) => {
              if (!/^[A-Z0-9]{6,12}$/.test(data)) set(true);
              else go(ROUTES.STUDENT_CLASS.JOIN, undefined, { code: data }, true);
            }}
          />
        ) : (
          <Button label="Cho phép sử dụng camera" onPress={() => void request()} />
        ))}
      {(error || permission?.status === 'denied') && (
        <Hint>Không thể quét. Kiểm tra mã lớp hoặc quyền camera trong cài đặt.</Hint>
      )}
      <Button
        label="Nhập mã thủ công"
        variant="soft"
        onPress={() => go(ROUTES.STUDENT_CLASS.JOIN, undefined, {}, true)}
      />
    </Page>
  );
}
