import { QueryClient } from '@tanstack/react-query';
import { HttpClientError } from './client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (n, e) => n < 1 && (!(e instanceof HttpClientError) || e.status >= 500),
      staleTime: 15000,
    },
    mutations: { retry: false },
  },
});
export const keys = {
  account: (userId: string) => ['account', userId] as const,
  classes: (userId: string) => [...keys.account(userId), 'classes'] as const,
};
export const errorMessage = (e: unknown) =>
  e instanceof HttpClientError ? e.message : 'Không thể kết nối. Vui lòng thử lại.';
