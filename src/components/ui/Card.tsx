import type { PropsWithChildren } from 'react';
import { Pressable, View, type PressableProps, type ViewProps } from 'react-native';

import { cn } from '@/utils';

export interface CardProps extends PropsWithChildren<ViewProps> {
  onPress?: PressableProps['onPress'];
  padded?: boolean;
  bordered?: boolean;
  className?: string;
}

export function Card({
  children,
  onPress,
  padded = true,
  bordered = true,
  className,
  ...props
}: CardProps) {
  const baseClass = cn(
    'rounded-[16px] bg-surface',
    bordered && 'border border-border',
    padded && 'p-4',
    className
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} className={cn(baseClass, 'active:opacity-90')}>
        {children}
      </Pressable>
    );
  }

  return (
    <View className={baseClass} {...props}>
      {children}
    </View>
  );
}
