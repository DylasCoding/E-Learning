import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native';

import { NetHocColors } from '@/constants/theme';
import { cn } from '@/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
  textClassName?: string;
}

const CONTAINER_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary active:bg-primary-dark',
  secondary: 'bg-surface border border-border active:bg-slate-50',
  outline: 'bg-transparent border border-primary active:bg-primary-soft/50',
  soft: 'bg-primary-soft active:bg-blue-200',
  ghost: 'bg-transparent active:bg-slate-100',
  danger: 'bg-danger active:bg-red-800',
};

const TEXT_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-ink-primary',
  outline: 'text-primary',
  soft: 'text-primary',
  ghost: 'text-primary',
  danger: 'text-white',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 rounded-[10px]',
  md: 'h-12 px-4 rounded-[12px]',
  lg: 'h-[52px] px-5 rounded-[12px]',
};

const TEXT_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'text-[13px]',
  md: 'text-[14px]',
  lg: 'text-[14px]',
};

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled = false,
  fullWidth = true,
  leftIcon,
  rightIcon,
  className,
  textClassName,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const spinnerColor =
    variant === 'primary' || variant === 'danger' ? NetHocColors.white : NetHocColors.primary;

  return (
    <Pressable
      disabled={isDisabled}
      accessibilityRole="button"
      className={cn(
        'flex-row items-center justify-center gap-2',
        SIZE_CLASSES[size],
        CONTAINER_VARIANTS[variant],
        fullWidth && 'w-full',
        isDisabled && 'opacity-50',
        className
      )}
      {...props}>
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {leftIcon}
          <Text
            className={cn(
              'font-semibold',
              TEXT_SIZE_CLASSES[size],
              TEXT_VARIANTS[variant],
              textClassName
            )}>
            {label}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
}
