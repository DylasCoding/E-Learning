import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export interface AuthTopBarProps {
  rightLabel: string;
  onBack?: () => void;
}

/**
 * Exact Figma top bar for FA02, FA02b, FA03, F005-F012:
 * Borderless row on #f8fafc with Figma back chevron on left and secondary label on right.
 */
export function AuthTopBar({ rightLabel, onBack }: AuthTopBarProps) {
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
    <View className="h-11 flex-row items-center justify-between">
      <Pressable
        onPress={handleBack}
        hitSlop={12}
        accessibilityLabel="Quay lại"
        className="h-10 w-10 items-start justify-center active:opacity-60">
        <Image
          source={require('@/assets/figma/icon-back.svg')}
          style={{ width: 24, height: 24 }}
          contentFit="contain"
        />
      </Pressable>

      <Text className="text-[12px] font-medium text-ink-secondary">{rightLabel}</Text>
    </View>
  );
}
