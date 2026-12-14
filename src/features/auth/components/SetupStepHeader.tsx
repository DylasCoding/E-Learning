import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { NetHocColors } from '@/constants/theme';

export interface SetupStepHeaderProps {
  step: number;
  totalSteps?: number;
  onBack?: () => void;
}

export function SetupStepHeader({ step, totalSteps = 5, onBack }: SetupStepHeaderProps) {
  const progressPct = Math.min(100, Math.max(0, (step / totalSteps) * 100));

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <View className="gap-3 px-5 pb-2 pt-2">
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          accessibilityLabel="Quay lại"
          className="h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface active:bg-slate-100">
          <ChevronLeft size={20} color={NetHocColors.textPrimary} />
        </Pressable>

        <Text className="text-[13px] font-semibold text-ink-secondary">
          Thiết lập · {step} / {totalSteps}
        </Text>

        <View className="w-9" />
      </View>

      <View className="h-[5px] w-full overflow-hidden rounded-full bg-border">
        <View
          className="h-full rounded-full bg-primary"
          style={{ width: `${progressPct}%` }}
        />
      </View>
    </View>
  );
}
