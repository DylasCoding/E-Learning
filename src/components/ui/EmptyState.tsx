import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { cn } from '@/utils';

import { Button } from './Button';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <View className={cn('items-center justify-center px-6 py-10', className)}>
      {icon ? (
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft">
          {icon}
        </View>
      ) : null}
      <Text className="text-center text-[16px] font-bold text-ink-primary">{title}</Text>
      {description ? (
        <Text className="mt-1.5 text-center text-[13px] leading-[20px] text-ink-secondary">
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View className="mt-5 w-full max-w-[240px]">
          <Button label={actionLabel} size="md" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
