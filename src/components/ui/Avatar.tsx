import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { cn } from '@/utils';

export type AvatarSize = 'profile' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  name: string;
  uri?: string;
  size?: AvatarSize;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, { box: string; text: string }> = {
  profile: { box: 'h-12 w-12', text: 'text-[16px]' },
  sm: { box: 'h-8 w-8', text: 'text-[12px]' },
  md: { box: 'h-10 w-10', text: 'text-[14px]' },
  lg: { box: 'h-14 w-14', text: 'text-[18px]' },
  xl: { box: 'h-20 w-20', text: 'text-[24px]' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, uri, size = 'md', className }: AvatarProps) {
  const styles = SIZE_CLASSES[size];

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{
          width: { sm: 32, md: 40, profile: 48, lg: 56, xl: 80 }[size],
          aspectRatio: 1,
          borderRadius: 40,
        }}
        contentFit="cover"
        className={cn('rounded-full bg-primary-soft', styles.box, className)}
      />
    );
  }

  return (
    <View
      className={cn(
        'items-center justify-center rounded-full bg-primary-soft',
        styles.box,
        className,
      )}
    >
      <Text className={cn('font-bold text-primary', styles.text)}>{getInitials(name)}</Text>
    </View>
  );
}
