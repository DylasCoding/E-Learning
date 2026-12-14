import { View, type ViewProps } from 'react-native';

import { cn } from '@/utils';

export interface SkeletonProps extends ViewProps {
  className?: string;
}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return <View className={cn('rounded-[10px] bg-slate-200', className)} {...props} />;
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <View className={cn('gap-3 rounded-[16px] border border-border bg-surface p-4', className)}>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-1/2" />
    </View>
  );
}
