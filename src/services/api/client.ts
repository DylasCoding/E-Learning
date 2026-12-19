import { Platform } from 'react-native';

import { APP_CONFIG } from '@/constants/config';
import type { ApiError } from '@/types';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  /** Explicit bearer token. When omitted the registered session token is used. */
  token?: string | null;
  /** Skip the automatic refresh-and-retry on 401 (used by auth endpoints). */
  skipRefresh?: boolean;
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

/**
 * Session hooks registered by the auth layer. Keeping them as callbacks avoids an
 * import cycle between the HTTP client and the auth store.
 */
interface SessionBridge {
  getAccessToken: () => string | null;
  /** Returns a new access token, or null when the session can no longer be refreshed. */
  refresh: () => Promise<string | null>;
  onExpired: () => void;
}

let session: SessionBridge | null = null;
let refreshing: Promise<string | null> | null = null;

export function registerSessionBridge(bridge: SessionBridge) {
  session = bridge;
}

/** Current access token, for requests made outside this client (file downloads). */
export function getAccessToken() {
  return session?.getAccessToken() ?? null;
}

const ERROR_MESSAGES: Record<number, string> = {
  400: 'Dữ liệu không hợp lệ.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu.',
  409: 'Dữ liệu đã thay đổi, vui lòng thử lại.',
  429: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
};

async function send<T>(path: string, options: RequestOptions, token: string | null): Promise<T> {
  const { body, headers, timeoutMs = APP_CONFIG.requestTimeoutMs, token: _t, skipRefresh: _s, ...rest } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;

  try {
    let response: Response;
    try {
      response = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
        ...rest,
        signal: controller.signal,
        // Web keeps the refresh token in an HttpOnly cookie scoped to /v1/auth.
        credentials: Platform.OS === 'web' ? 'include' : rest.credentials,
        headers: {
          // fetch sets the multipart boundary itself when the body is FormData.
          ...(isForm ? {} : { 'Content-Type': 'application/json' }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new HttpClientError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Không kết nối được máy chủ. Kiểm tra mạng hoặc backend rồi thử lại.',
      });
    }

    const contentType = response.headers.get('content-type') ?? '';
    const payload = contentType.includes('application/json')
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const errorPayload =
        typeof payload === 'object' && payload !== null
          ? (payload as Partial<ApiError>)
          : { message: typeof payload === 'string' ? payload : response.statusText };
      // Backend business errors are Vietnamese; framework defaults ("Unauthorized") are not.
      const serverMessage = typeof errorPayload.message === 'string' ? errorPayload.message : '';
      const message = /[^\u0000-\u007f]/.test(serverMessage)
        ? serverMessage
        : (ERROR_MESSAGES[response.status] ?? 'Có lỗi xảy ra, vui lòng thử lại.');

      throw new HttpClientError({
        status: response.status,
        message,
        code: errorPayload.code,
        details: errorPayload.details,
      });
    }

    return payload as T;
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = options.token !== undefined ? options.token : (session?.getAccessToken() ?? null);
  try {
    return await send<T>(path, options, token);
  } catch (err) {
    const canRefresh =
      err instanceof HttpClientError &&
      err.status === 401 &&
      !options.skipRefresh &&
      options.token === undefined &&
      Boolean(token) &&
      session;
    if (!canRefresh || !session) throw err;

    refreshing ??= session.refresh().finally(() => {
      refreshing = null;
    });
    const next = await refreshing;
    if (!next) {
      session.onExpired();
      throw err;
    }
    return send<T>(path, options, next);
  }
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'POST', body: body ?? {} }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'body' | 'method'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};

/** Calls the API and returns the `data` field of the `{ success, data }` envelope. */
export const api = {
  get: async <T>(path: string) => (await apiClient.get<{ data: T }>(path)).data,
  post: async <T>(path: string, body?: unknown) => (await apiClient.post<{ data: T }>(path, body)).data,
  /** Sends a multipart form (file upload). Uploads get a longer timeout than JSON calls. */
  upload: async <T>(path: string, form: FormData) =>
    (await request<{ data: T }>(path, { method: 'POST', body: form, timeoutMs: 120_000 })).data,
  patch: async <T>(path: string, body?: unknown) => (await apiClient.patch<{ data: T }>(path, body)).data,
  delete: async <T>(path: string) => (await apiClient.delete<{ data: T }>(path)).data,
};
