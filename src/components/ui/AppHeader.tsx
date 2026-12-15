import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { NetHocColors } from '@/constants/theme';
import { cn } from '@/utils';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  titleClassName?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: ReactNode;
  className?: string;
}

export function AppHeader({
  title,
  subtitle,
  titleClassName,
  showBack = true,
  onBack,
  rightSlot,
  className,
}: AppHeaderProps) {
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
    <View
      className={cn(
        'min-h-[52px] flex-row items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2.5',
        className
      )}>
      <View className="flex-1 flex-row items-center gap-2.5">
        {showBack ? (
          <Pressable
            onPress={handleBack}
            hitSlop={8}
            accessibilityLabel="Quay lại"
            className="h-9 w-9 items-center justify-center rounded-[10px] bg-background active:bg-slate-200">
            <ChevronLeft size={22} color={NetHocColors.textPrimary} />
          </Pressable>
        ) : null}

        <View className="flex-1">
          <Text className={cn("text-[17px] font-bold text-ink-primary", titleClassName)} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text className="text-[12px] text-ink-secondary" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {rightSlot ? <View className="shrink-0 flex-row items-center gap-2">{rightSlot}</View> : null}
    </View>
  );
}
