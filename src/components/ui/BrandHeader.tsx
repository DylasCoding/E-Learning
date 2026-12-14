import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { APP_CONFIG } from '@/constants/config';
import { cn } from '@/utils';

export interface BrandHeaderProps {
  className?: string;
}

/**
 * Exact Figma Brand Mark: 36x36 #2563eb rounded-[12px] box with Figma book SVG + 20px Bold #2563eb "Nét Học".
 */
export function BrandHeader({ className }: BrandHeaderProps) {
  return (
    <View className={cn('h-11 flex-row items-center gap-[10px]', className)}>
      <View className="h-9 w-9 items-center justify-center rounded-[12px] bg-primary">
        <Image
          source={require('@/assets/figma/brand-book-white.svg')}
          style={{ width: 22, height: 22 }}
          contentFit="contain"
        />
      </View>
      <Text className="text-[20px] font-bold tracking-[-0.8px] text-primary">
        {APP_CONFIG.appName}
      </Text>
    </View>
  );
}
