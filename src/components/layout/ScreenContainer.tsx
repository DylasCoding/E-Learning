import type { PropsWithChildren } from 'react';
import { View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cn } from '@/utils';

export interface ScreenContainerProps extends PropsWithChildren<ViewProps> {
  safeArea?: boolean;
  className?: string;
}

/**
 * Base layout wrapper for screens using NativeWind classes.
 */
export function ScreenContainer({
  children,
  safeArea = true,
  className,
  ...props
}: ScreenContainerProps) {
  const Container = safeArea ? SafeAreaView : View;

  return (
    <Container className={cn('flex-1 bg-white dark:bg-black', className)} {...props}>
      {children}
    </Container>
  );
}
