import { AlertCircle } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { NetHocColors } from '@/constants/theme';
import { cn } from '@/utils';

import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Đã xảy ra lỗi',
  description = 'Không thể tải dữ liệu lúc này. Vui lòng thử lại.',
  retryLabel = 'Thử lại',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <View className={cn('items-center justify-center px-6 py-10', className)}>
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-danger-soft">
        <AlertCircle size={28} color={NetHocColors.error} />
      </View>
      <Text className="text-center text-[16px] font-bold text-ink-primary">{title}</Text>
      <Text className="mt-1.5 text-center text-[13px] leading-[20px] text-ink-secondary">
        {description}
      </Text>
      {onRetry ? (
        <View className="mt-5 w-full max-w-[220px]">
          <Button label={retryLabel} size="md" variant="primary" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}
