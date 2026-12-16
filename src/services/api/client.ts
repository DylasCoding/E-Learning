import { APP_CONFIG } from '@/constants/config';
import type { ApiError } from '@/types';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  binary?: boolean;
  timeoutMs?: number;
  token?: string | null;
}

export class HttpClientError extends Error implements ApiError {
  status: number;
  code?: string;
  details?: Record<string, string[]>;

  constructor({ status, message, code, details }: ApiError) {
    super(message);
    this.name = 'HttpClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let identity: () => string | undefined = () => undefined;
let current: () => string | null = () => null;
let renew: () => Promise<string | null> = async () => null;
export function configureSessionTransport(
  read: typeof current,
  refresh: typeof renew,
  account: typeof identity,
) {
  identity = account;
  current = read;
  renew = refresh;
}

async function request<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const {
    body,
    binary,
    headers,
    timeoutMs = APP_CONFIG.requestTimeoutMs,
    token = current(),
    ...rest
  } = options;

  if (!APP_CONFIG.apiBaseUrl) throw new HttpClientError({ status: 0, message: 'Chưa cấu hình API.' });
  const form = typeof FormData !== 'undefined' && body instanceof FormData;
  const actor = identity();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
      ...rest,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        ...(!form ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: form ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (token && actor !== identity())
      throw new HttpClientError({ status: 401, message: 'Phiên đăng nhập đã đổi.' });
    if (response.ok && binary) return (await response.arrayBuffer()) as T;
    const contentType = response.headers.get('content-type') ?? '';
    const payload = contentType.includes('application/json')
      ? await response.json()
      : await response.text();

    if (
      response.status === 401 &&
      token &&
      !retried &&
      !['/auth/login', '/auth/refresh', '/auth/logout', '/auth/register'].includes(path)
    ) {
      const next = token === current() ? await renew() : current();
      if (next && actor === identity()) return request<T>(path, { ...options, token: next }, true);
    }
    if (!response.ok) {
      const errorPayload =
        typeof payload === 'object' && payload !== null
          ? (payload as Partial<ApiError>)
          : { message: typeof payload === 'string' ? payload : response.statusText };

      throw new HttpClientError({
        status: response.status,
        message: errorPayload.message ?? 'Request failed',
        code: errorPayload.code,
        details: errorPayload.details,
      });
    }

    return payload as T;
  } finally {
    clearTimeout(timer);
  }
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
