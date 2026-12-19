import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { APP_CONFIG } from '@/constants/config';
import { HttpClientError } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

/**
 * Small cached loader for screens that read API data directly.
 *
 * In offline mock mode (EXPO_PUBLIC_USE_MOCK_API=true) it returns the fixture
 * unchanged. Against the real API it loads once per key, shares the result between
 * screens, and exposes `reload` for pull-to-refresh or after a write.
 */
interface Entry {
  data?: unknown;
  error?: string;
  loading: boolean;
}

const cache = new Map<string, Entry>();
const loaders = new Map<string, () => Promise<unknown>>();
const listeners = new Set<() => void>();
const EMPTY: Entry = { loading: true };

const notify = () => listeners.forEach((l) => l());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function load(key: string, loader: () => Promise<unknown>) {
  loaders.set(key, loader);
  const prev = cache.get(key);
  cache.set(key, { ...prev, loading: true });
  notify();
  loader()
    .then((data) => cache.set(key, { data, loading: false }))
    .catch((err) =>
      cache.set(key, {
        data: prev?.data,
        loading: false,
        error: err instanceof HttpClientError ? err.message : 'Không tải được dữ liệu.',
      })
    )
    .finally(notify);
}

/**
 * Reloads cached entries whose key starts with `prefix`. Screens keep showing the
 * previous data until the new data arrives.
 */
export function invalidateLive(prefix = '') {
  for (const key of [...cache.keys()]) {
    if (!key.slice(key.indexOf(':') + 1).startsWith(prefix)) continue;
    const loader = loaders.get(key);
    if (loader) load(key, loader);
    else cache.delete(key);
  }
  notify();
}

export interface LiveResult<T> {
  data: T;
  loading: boolean;
  error?: string;
  reload: () => void;
  live: boolean;
}

export function useLive<T>(key: string | null, loader: () => Promise<T>, fallback: T, empty: T): LiveResult<T> {
  const live = !APP_CONFIG.useMockApi;
  // Wait for the restored session, and keep each account's cache separate.
  const userId = useAuthStore((s) => (s.hydrated && s.accessToken ? s.user?.id : undefined));
  const activeKey = live && key && userId ? `${userId}:${key}` : null;
  const entry = useSyncExternalStore(
    subscribe,
    () => (activeKey ? (cache.get(activeKey) ?? EMPTY) : EMPTY),
    () => EMPTY
  );

  useEffect(() => {
    if (activeKey && !cache.has(activeKey)) load(activeKey, loader);
    // The loader is keyed: a new key means new inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  const reload = useCallback(() => {
    if (activeKey) load(activeKey, loader);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  if (!live) return { data: fallback, loading: false, reload, live };
  return {
    data: (entry.data as T | undefined) ?? empty,
    loading: entry.loading,
    error: entry.error,
    reload,
    live,
  };
}

/**
 * Runs an API write in live mode only (offline mock mode keeps the screen's local
 * behaviour). Failures show a toast and call `onError`, for example to reload.
 */
export function remote(work: () => Promise<unknown>, fallback: string, onError?: () => void) {
  if (APP_CONFIG.useMockApi) return;
  work().catch((err) => {
    useToastStore.getState().show(err instanceof HttpClientError ? err.message : fallback, 'error');
    onError?.();
  });
}
