import { Text, View } from 'react-native';

import { cn } from '@/utils';

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
  textClassName?: string;
}

const BG_MAP: Record<BadgeTone, string> = {
  primary: 'bg-primary-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
  neutral: 'bg-slate-100',
};

const TEXT_MAP: Record<BadgeTone, string> = {
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-ink-secondary',
};

export function Badge({ label, tone = 'primary', className, textClassName }: BadgeProps) {
  return (
    <View className={cn('self-start rounded-full px-2.5 py-1', BG_MAP[tone], className)}>
      <Text className={cn('text-[11px] font-semibold', TEXT_MAP[tone], textClassName)}>
        {label}
      </Text>
    </View>
  );
}
