import { Scanner } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { QrCode } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

/**
 * F015-Q — Tham gia lớp — Quét mã QR
 */
export default function JoinClassQrScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Scanner />;
}
function DemoScreen() {
  const showToast = useToastStore((s) => s.show);

  const simulateScan = (code: string) => {
    showToast(`Đã quét mã lớp ${code}`, 'success');
    router.replace({ pathname: ROUTES.STUDENT_CLASS.JOIN, params: { code } });
  };

  return (
    <ScreenContainer className="bg-[#0f172a]">
      <AppHeader
        title="Quét mã QR lớp học"
        className="border-slate-800 bg-[#0f172a]"
      />

      <View className="flex-1 items-center justify-between px-6 py-8">
        <Text className="text-center text-[14px] leading-[21px] text-slate-300">
          Đưa mã QR do giảng viên chiếu trên màn hình vào khung vuông bên dưới.
        </Text>

        <View className="h-64 w-64 items-center justify-center rounded-[24px] border-2 border-primary bg-slate-900/70">
          <QrCode size={96} color={NetHocColors.primarySoft} strokeWidth={1.5} />
          <Text className="mt-4 text-[12px] font-medium text-slate-300">
            Đang căn chỉnh khung quét...
          </Text>
        </View>

        <Card className="w-full gap-2.5 bg-slate-900 border-slate-800">
          <Text className="text-[12px] font-semibold text-slate-400">
            Mô phỏng quét nhanh (Demo / Web)
          </Text>
          <Button
            label="Quét thành công mã AI2026"
            size="md"
            onPress={() => simulateScan('AI2026')}
          />
          <Button
            label="Nhập mã thủ công"
            variant="secondary"
            size="md"
            onPress={() => router.back()}
          />
        </Card>
      </View>
    </ScreenContainer>
  );
}
