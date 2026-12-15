import type { PropsWithChildren } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface BottomSheetProps extends PropsWithChildren {
  visible: boolean;
  title?: string;
  subtitle?: string;
  scrollable?: boolean;
  showHandle?: boolean;
  onClose: () => void;
}

export function BottomSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
  scrollable = false,
  showHandle = true,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        className={
          showHandle ? 'flex-1 justify-end bg-black/45' : 'flex-1 justify-end bg-ink-primary/35'
        }
      >
        <Pressable
          onPress={() => {}}
          className="rounded-t-[24px] bg-surface px-5 pt-3"
          style={{
            paddingBottom: Math.max(insets.bottom, 20),
            maxHeight: scrollable ? '85%' : undefined,
          }}
        >
          {showHandle ? (
            <View className="mb-4 items-center">
              <View className="h-1 w-10 rounded-full bg-slate-300" />
            </View>
          ) : (
            <View className="h-2" />
          )}

          {title ? (
            <View className="mb-4">
              <Text className="text-[18px] font-bold text-ink-primary">{title}</Text>
              {subtitle ? (
                <Text className="mt-1 text-[13px] text-ink-secondary">{subtitle}</Text>
              ) : null}
            </View>
          ) : null}

          {scrollable ? (
            <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
          ) : (
            children
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
