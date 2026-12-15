import type { PropsWithChildren } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/utils';

export interface ScreenContainerProps extends PropsWithChildren<ViewProps> {
  safeArea?: boolean;
  bottomSafeArea?: boolean;
  className?: string;
}

/**
 * Base layout wrapper for screens using NativeWind classes.
 * Uses `useSafeAreaInsets` directly on `View` so NativeWind classes (`px-*`, `pt-*`, `bg-*`)
 * are never clobbered by native `SafeAreaView` inline padding overrides across iOS, Android, and Web.
 */
export function ScreenContainer({
  children,
  safeArea = true,
  bottomSafeArea = false,
  className,
  style,
  ...props
}: ScreenContainerProps) {
  const insets = useSafeAreaInsets();
  const topInset = safeArea ? Math.max(insets.top, Platform.OS === 'web' ? 44 : 0) : 0;
  const bottomInset = bottomSafeArea ? insets.bottom : 0;

  return (
    <View
      className={cn('flex-1 bg-background', className)}
      style={[{ paddingTop: topInset, paddingBottom: bottomInset }, style]}
      {...props}>
      {children}
    </View>
  );
}
