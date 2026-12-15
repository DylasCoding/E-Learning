import { Image } from 'expo-image';
import { Eye } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { NetHocColors } from '@/constants/theme';
import { cn } from '@/utils';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  isPassword?: boolean;
  required?: boolean;
  containerClassName?: string;
  inputWrapperClassName?: string;
}

/**
 * Exact Figma `NetHocTextField`:
 * - 13px SemiBold #0f172a label
 * - 48px white surface, 1px #e2e8f0 border, 12px radius
 * - Primary blue (#2563eb) icons matching Figma FA01/FA02/FA03
 */
export function TextField({
  label,
  helperText,
  errorText,
  leftIcon,
  rightIcon,
  isPassword = false,
  required = false,
  editable = true,
  containerClassName,
  inputWrapperClassName,
  className,
  ...props
}: TextFieldProps) {
  const [hidden, setHidden] = useState(isPassword);
  const [focused, setFocused] = useState(false);

  const hasError = Boolean(errorText);

  return (
    <View className={cn('w-full gap-[6px]', containerClassName)}>
      {label ? (
        <Text className="text-[13px] font-semibold text-ink-primary">
          {label}
          {required ? <Text className="text-danger"> *</Text> : null}
        </Text>
      ) : null}

      <View
        className={cn(
          props.multiline?'min-h-[112px]':'h-[48px]',
          'w-full flex-row items-center gap-2 rounded-[12px] border bg-surface px-3',
          hasError
            ? 'border-danger bg-danger-soft/30'
            : focused
              ? 'border-primary'
              : 'border-border',
          !editable && 'bg-slate-100 opacity-75',
          inputWrapperClassName
        )}>
        {leftIcon ? <View className="shrink-0">{leftIcon}</View> : null}

        <TextInput
          accessibilityLabel={label??props.placeholder}
          editable={editable}
          secureTextEntry={isPassword ? hidden : props.secureTextEntry}
          placeholderTextColor={NetHocColors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          className={cn('flex-1 text-[14px] text-ink-primary', className)}
          {...props}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            accessibilityRole="button"
            hitSlop={8}
            accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}>
            {hidden ? (
              <Image
                source={require('@/assets/figma/icon-eye-off-blue.svg')}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            ) : (
              <Eye size={20} color={NetHocColors.primary} />
            )}
          </Pressable>
        ) : rightIcon ? (
          <View className="shrink-0">{rightIcon}</View>
        ) : null}
      </View>

      {hasError && errorText?.trim() ? (
        <Text className="text-[12px] text-danger">{errorText}</Text>
      ) : helperText ? (
        <Text className="text-[12px] text-ink-secondary">{helperText}</Text>
      ) : null}
    </View>
  );
}
