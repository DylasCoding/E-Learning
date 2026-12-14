import { router, useLocalSearchParams } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

/**
 * FA02b — Đăng ký — Xác thực email
 */
export default function VerifyEmailScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const [code, setCode] = useState('482910');
  const showPreset = useToastStore((s) => s.showPreset);

  const handleContinue = () => {
    if (code.trim().length < 6) {
      showPreset('required', 'Vui lòng nhập đủ 6 chữ số xác thực');
      return;
    }
    router.replace(ROUTES.AUTH.ROLE);
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Xác thực email" />

      <View className="flex-1 justify-between px-5 pb-5 pt-6">
        <View className="gap-6">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft">
            <MailCheck size={28} color={NetHocColors.primary} />
          </View>

          <View className="gap-2">
            <Text className="text-[24px] font-bold text-ink-primary">Kiểm tra hộp thư của bạn</Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              Chúng tôi đã gửi mã xác thực 6 chữ số đến{' '}
              <Text className="font-semibold text-ink-primary">
                {email || 'email của bạn'}
              </Text>
              .
            </Text>
          </View>

          <TextField
            label="Mã xác thực (OTP)"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="Nhập 6 chữ số"
            helperText="Chế độ demo: nhập bất kỳ 6 chữ số nào để tiếp tục."
          />

          <View className="flex-row items-center gap-1.5">
            <Text className="text-[13px] text-ink-secondary">Chưa nhận được mã?</Text>
            <Pressable onPress={() => showPreset('resend')}>
              <Text className="text-[13px] font-semibold text-primary">Gửi lại email</Text>
            </Pressable>
          </View>
        </View>

        <Button label="Xác nhận và tiếp tục" onPress={handleContinue} />
      </View>
    </ScreenContainer>
  );
}
