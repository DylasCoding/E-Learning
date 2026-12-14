import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';
import { useToastStore, type ToastTone } from '@/store/useToastStore';

function getIconStyle(tone: ToastTone): { symbol: string; color: string } {
  switch (tone) {
    case 'warning':
      return { symbol: '!', color: NetHocColors.toastWarning };
    case 'error':
      return { symbol: '!', color: NetHocColors.toastError };
    case 'info':
      return { symbol: '✓', color: NetHocColors.toastSuccess };
    case 'success':
    default:
      return { symbol: '✓', color: NetHocColors.toastSuccess };
  }
}

/**
 * Global Toast overlay matching Figma `Overlays & Toast (bổ sung)`.
 * Mount once inside `<AppProviders>` so any screen can trigger toasts via `useToastStore`.
 */
export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const hide = useToastStore((s) => s.hide);
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  const icon = getIconStyle(toast.tone);

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-5 right-5 z-50"
      style={{ bottom: Math.max(insets.bottom, 16) + 72 }}>
      <Pressable
        onPress={hide}
        accessibilityRole="alert"
        className="flex-row items-center gap-[10px] rounded-[12px] bg-[#171c29] px-4 py-[14px]"
        style={{
          shadowColor: '#000000',
          shadowOpacity: 0.18,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}>
        <Text
          className="text-[15px] font-semibold"
          style={{ color: icon.color }}>
          {icon.symbol}
        </Text>
        <Text className="flex-1 text-[14px] font-medium text-white" numberOfLines={2}>
          {toast.message}
        </Text>
      </Pressable>
    </View>
  );
}
