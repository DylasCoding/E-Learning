import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Copy, Share2 } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

/**
 * F054 — Tạo lớp thành công (mã lớp + sao chép + chia sẻ)
 */
export default function CreateClassSuccessScreen() {
  const { id, code, name } = useLocalSearchParams<{ id?: string; code?: string; name?: string }>();
  const classCode = code ?? 'K7M2QX';
  const showPreset = useToastStore((s) => s.showPreset);

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-5 pt-14">
        <View className="items-center gap-4">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-success-soft">
            <CheckCircle2 size={42} color={NetHocColors.success} />
          </View>

          <Text className="text-center text-[26px] font-bold text-ink-primary">
            Tạo lớp thành công!
          </Text>
          <Text className="text-center text-[14px] leading-[21px] text-ink-secondary">
            Lớp <Text className="font-bold text-ink-primary">{name || 'Lớp học mới'}</Text> đã sẵn
            sàng. Chia sẻ mã bên dưới cho sinh viên tham gia.
          </Text>

          <View className="mt-3 w-full items-center gap-3 rounded-[20px] bg-primary-soft p-6">
            <Text className="text-[12px] font-bold tracking-[0.8px] text-ink-secondary">
              MÃ THAM GIA LỚP
            </Text>
            <Text className="text-[36px] font-bold tracking-[4px] text-primary">{classCode}</Text>

            <View className="mt-1 w-full flex-row gap-3">
              <View className="flex-1">
                <Button
                  label="Sao chép"
                  size="md"
                  leftIcon={<Copy size={16} color={NetHocColors.white} />}
                  onPress={() => showPreset('copy', `Đã sao chép mã lớp ${classCode}`)}
                />
              </View>
              <View className="flex-1">
                <Button
                  label="Chia sẻ"
                  variant="secondary"
                  size="md"
                  leftIcon={<Share2 size={16} color={NetHocColors.primary} />}
                  onPress={() => showPreset('share')}
                />
              </View>
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <Button
            label="Vào lớp học ngay"
            onPress={() =>
              router.replace({
                pathname: ROUTES.LECTURER_CLASS.DETAIL,
                params: { id: id ?? 'cls-ux01' },
              })
            }
          />
          <Button
            label="Về danh sách lớp"
            variant="outline"
            onPress={() => router.replace(ROUTES.LECTURER_TABS.CLASSES)}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
