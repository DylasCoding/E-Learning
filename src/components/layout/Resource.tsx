import { router, type Href } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { AppHeader, Button } from '@/components/ui';
import { errorMessage } from '@/services/api/query';
import { ScreenContainer } from './ScreenContainer';

export function go(pathname: string, id?: string, params: Record<string, string> = {}, replace = false) {
  const href = { pathname, params: { ...params, ...(id ? { id } : {}) } } as Href;
  if (replace) router.replace(href);
  else router.push(href);
}
export function Page({
  title,
  children,
  tab = false,
  right,
}: { title: string; tab?: boolean; right?: ReactNode } & PropsWithChildren) {
  return (
    <ScreenContainer bottomSafeArea={!tab}>
      {tab ? null : (
        <AppHeader
          title={title}
          rightSlot={right}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 50 }}
      >
        {tab && (
          <View className="flex-row items-center justify-between">
            <Text className="flex-1 text-[26px] font-bold text-ink-primary">{title}</Text>
            {right}
          </View>
        )}
        {children}
      </ScrollView>
    </ScreenContainer>
  );
}
export function Heading({ children }: PropsWithChildren) {
  return <Text className="text-[17px] font-bold text-ink-primary">{children}</Text>;
}
export function Hint({ children }: PropsWithChildren) {
  return <Text className="text-[14px] leading-5 text-ink-secondary">{children}</Text>;
}
export function Result<T>({
  query,
  children,
  empty = 'Chưa có dữ liệu',
}: {
  query: { data?: T; error: unknown; refetch: () => unknown };
  children: (data: T) => ReactNode;
  empty?: string;
}) {
  if (query.error)
    return (
      <View className="gap-2">
        <Hint>{errorMessage(query.error)}</Hint>
        <Button variant="soft" label="Thử lại" onPress={() => query.refetch()} />
      </View>
    );
  if (query.data === undefined) return <ActivityIndicator color="#2563eb" />;
  if (Array.isArray(query.data) && !query.data.length) return <Hint>{empty}</Hint>;
  return <>{children(query.data)}</>;
}
export function Action({
  label,
  task,
  body = {},
  soft = false,
  disabled = false,
}: {
  label: string;
  task: { isPending: boolean; error: unknown; mutate: (body: unknown) => void };
  body?: unknown;
  soft?: boolean;
  disabled?: boolean;
}) {
  return (
    <>
      <Button
        label={label}
        variant={soft ? 'soft' : 'primary'}
        loading={task.isPending}
        disabled={disabled}
        onPress={() => task.mutate(body)}
      />
      {task.error ? <Text className="text-danger">{errorMessage(task.error)}</Text> : null}
    </>
  );
}
