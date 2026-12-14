import { BookOpen } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { APP_CONFIG } from '@/constants/config';
import { NetHocColors } from '@/constants/theme';
import { cn } from '@/utils';

export interface BrandHeaderProps {
  className?: string;
}

/**
 * Brand mark matching Figma `FA01`: 36x36 primary rounded-[12px] box + "Nét Học" title.
 */
export function BrandHeader({ className }: BrandHeaderProps) {
  return (
    <View className={cn('h-11 flex-row items-center gap-[10px]', className)}>
      <View className="h-9 w-9 items-center justify-center rounded-[12px] bg-primary">
        <BookOpen size={20} color={NetHocColors.white} strokeWidth={2.2} />
      </View>
      <Text className="text-[20px] font-bold tracking-[-0.6px] text-primary">
        {APP_CONFIG.appName}
      </Text>
    </View>
  );
}
