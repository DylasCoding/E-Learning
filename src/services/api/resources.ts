import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiResponse } from '@/types';
import { apiClient } from './client';
import { keys, queryClient } from './query';

export function useResource<T>(path: string, enabled = true, interval?: number, refreshOnMount = false) {
  const uid = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: [...keys.account(uid ?? ''), path],
    queryFn: async () => (await apiClient.get<ApiResponse<T>>(path)).data,
    enabled: !!uid && enabled,
    refetchOnMount: refreshOnMount ? 'always' : true,
    refetchInterval: interval || false,
  });
}
export function useWrite<T = unknown>(
  path: string,
  after?: (value: T) => void,
  method: 'post' | 'patch' | 'delete' = 'post',
) {
  const uid = useAuthStore((s) => s.user?.id);
  return useMutation({
    mutationFn: async (body: unknown) =>
      (
        await (method === 'delete'
          ? apiClient.delete<ApiResponse<T>>(path)
          : apiClient[method]<ApiResponse<T>>(path, body))
      ).data,
    onSuccess: (value) => {
      if (!uid || uid !== useAuthStore.getState().user?.id) return;
      void queryClient.invalidateQueries({ queryKey: keys.account(uid) });
      after?.(value);
    },
  });
}
