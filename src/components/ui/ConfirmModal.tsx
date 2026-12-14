import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { Button, type ButtonVariant } from './Button';

export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  description?: string;
  icon?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  visible,
  title,
  description,
  icon,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  confirmVariant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        onPress={onCancel}
        className="flex-1 items-center justify-center bg-black/50 px-6">
        <Pressable
          onPress={() => {}}
          className="w-full max-w-[350px] rounded-[20px] bg-surface p-5">
          {icon ? <View className="mb-3 items-center">{icon}</View> : null}
          <Text className="text-center text-[18px] font-bold text-ink-primary">{title}</Text>
          {description ? (
            <Text className="mt-2 text-center text-[14px] leading-[21px] text-ink-secondary">
              {description}
            </Text>
          ) : null}

          <View className="mt-5 flex-row gap-3">
            <View className="flex-1">
              <Button label={cancelLabel} variant="secondary" size="md" onPress={onCancel} />
            </View>
            <View className="flex-1">
              <Button
                label={confirmLabel}
                variant={confirmVariant}
                size="md"
                loading={loading}
                onPress={onConfirm}
              />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
