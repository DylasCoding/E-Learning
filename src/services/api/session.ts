import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AuthUser } from '@/features/auth/types';
import { STORAGE_KEYS } from '@/services/storage';

import { apiClient } from './client';

/** User object returned by the Nest API (/auth/login, /auth/me, PATCH /users/me). */
export interface BackendUser {
  id: string;
  email: string;
  role: 'student' | 'lecturer';
  fullName: string;
  studentCode?: string | null;
  department?: string | null;
  phone?: string | null;
  school?: string | null;
  schoolRequest?: string | null;
  createdAt: string;
}

export function toAuthUser(u: BackendUser): AuthUser {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    school: u.school ?? u.schoolRequest ?? undefined,
    studentCode: u.studentCode ?? undefined,
    department: u.department ?? undefined,
    phone: u.phone ?? undefined,
    createdAt: u.createdAt,
  };
}

// Native clients receive the refresh token in the body and keep it in SecureStore.
// Web receives it as an HttpOnly cookie, so nothing is stored in JavaScript.
export async function saveRefreshToken(token: string | undefined) {
  if (Platform.OS === 'web') return;
  if (token) await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, token);
  else await SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
}

async function refreshBody(): Promise<{ refreshToken: string } | Record<string, never> | null> {
  if (Platform.OS === 'web') return {};
  const refreshToken = await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
  return refreshToken ? { refreshToken } : null;
}

interface RotateResult {
  data: { user: BackendUser; tokens: { accessToken: string; refreshToken?: string } };
}

/** Rotates the refresh credential. Returns the new session or null when it is no longer valid. */
export async function rotateSession() {
  const body = await refreshBody();
  if (!body) return null;
  try {
    const res = await apiClient.post<RotateResult>('/auth/refresh', body, { token: null, skipRefresh: true });
    await saveRefreshToken(res.data.tokens.refreshToken);
    return { user: toAuthUser(res.data.user), accessToken: res.data.tokens.accessToken };
  } catch {
    await saveRefreshToken(undefined);
    return null;
  }
}

export async function revokeSession() {
  const body = await refreshBody();
  try {
    if (body) await apiClient.post('/auth/logout', body, { token: null, skipRefresh: true });
  } catch {
    // Logging out locally must still succeed when the API is unreachable.
  }
  await saveRefreshToken(undefined);
}
