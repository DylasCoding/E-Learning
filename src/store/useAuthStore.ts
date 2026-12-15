import { cleanLessons } from '@/services/storage/lessons';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { apiClient, configureSessionTransport, HttpClientError } from '@/services/api/client';
import { queryClient } from '@/services/api/query';
import type { ApiResponse } from '@/types';
import type { AuthSession } from '@/features/auth/types';
import { APP_CONFIG } from '@/constants/config';
import { authService } from '@/features/auth/services/authService';
import { useAssignmentFlowStore } from '@/features/assignments/store/useAssignmentFlowStore';
import { create } from 'zustand';

import type { AuthUser } from '@/features/auth';
import { useMockDbStore, type UserRole } from '@/mocks/db';
import { appStorage, STORAGE_KEYS } from '@/services/storage';

export interface OnboardingDraft {
  role: UserRole | null;
  school: string;
  schoolId?: string;
  schoolCity?: string;
  schoolLevel?: string;
  notificationsAllowed: boolean;
  cameraAllowed: boolean;
  libraryAllowed: boolean;
  fullName: string;
  studentCode: string;
  department: string;
  phone: string;
  avatarUri?: string;
}

const INITIAL_DRAFT: OnboardingDraft = {
  role: null,
  school: '',
  notificationsAllowed: false,
  cameraAllowed: false,
  libraryAllowed: false,
  fullName: '',
  studentCode: '',
  department: '',
  phone: '',
};

interface AuthState {
  hydrated: boolean;
  restoreError?: boolean;
  offlineId?: string;
  user: AuthUser | null;
  accessToken: string | null;
  hasSeenIntro: boolean;
  hasCompletedOnboarding: boolean;
  onboardingDraft: OnboardingDraft;
  hydrate: () => Promise<void>;
  setSession: (user: AuthUser, accessToken: string, completedOnboarding?: boolean) => Promise<void>;
  markIntroSeen: () => Promise<void>;
  updateOnboardingDraft: (patch: Partial<OnboardingDraft>) => void;
  completeOnboarding: (profilePatch?: Partial<AuthUser>) => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  updateCurrentUser: (patch: Partial<AuthUser>) => Promise<void>;
  logout: () => Promise<void>;
}

interface PersistedSession {
  user: AuthUser | null;
  accessToken: string | null;
  hasSeenIntro: boolean;
  hasCompletedOnboarding: boolean;
}

async function persistSession(data: PersistedSession) {
  if (!APP_CONFIG.useMockApi) {
    if(data.hasSeenIntro) await appStorage.setItem(STORAGE_KEYS.INTRO_SEEN,'1');
    return;
  }
  await appStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(data));
}

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  user: null,
  accessToken: null,
  hasSeenIntro: false,
  hasCompletedOnboarding: false,
  onboardingDraft: INITIAL_DRAFT,

  hydrate: async () => {
    if (!APP_CONFIG.useMockApi) {
      set({ restoreError: false, offlineId: undefined });
      try {
        const token = await refreshSession();
        const hasSeenIntro = !!token || (await appStorage.getItem(STORAGE_KEYS.INTRO_SEEN)) === '1';
        set({ hydrated: true, hasSeenIntro });
      } catch {
        const offlineId =
          !web && (await SecureStore.getItemAsync(key))
            ? await SecureStore.getItemAsync('lessonOwner')
            : null;
        set({ restoreError: true, offlineId: offlineId ?? undefined });
      }
      return;
    }
    try {
      const raw = await appStorage.getItem(STORAGE_KEYS.SESSION);
      if (raw && APP_CONFIG.useMockApi) {
        const parsed = JSON.parse(raw) as Partial<PersistedSession>;
        set({
          user: parsed.accessToken ? (await authService.getCurrentUser(parsed.accessToken)).data : null,
          accessToken: parsed.accessToken ?? null,
          hasSeenIntro: Boolean(parsed.hasSeenIntro),
          hasCompletedOnboarding: Boolean(parsed.hasCompletedOnboarding),
          hydrated: true,
        });
        return;
      }
    } catch {
      // Ignore corrupt cache and boot cleanly
    }
    set({ hydrated: true });
  },

  setSession: async (user, accessToken, completedOnboarding = true) => {
    const next: PersistedSession = {
      user,
      accessToken,
      hasSeenIntro: true,
      hasCompletedOnboarding: completedOnboarding,
    };
    set(next);
    await persistSession(next);
  },

  markIntroSeen: async () => {
    const state = get();
    set({ hasSeenIntro: true });
    await persistSession({
      user: state.user,
      accessToken: state.accessToken,
      hasSeenIntro: true,
      hasCompletedOnboarding: state.hasCompletedOnboarding,
    });
  },

  updateOnboardingDraft: (patch) =>
    set((state) => ({
      onboardingDraft: { ...state.onboardingDraft, ...patch },
    })),

  completeOnboarding: async (profilePatch) => {
    const { user, accessToken, onboardingDraft } = get();
    if (!APP_CONFIG.useMockApi || !user) return;
    const role = onboardingDraft.role ?? user?.role ?? 'student';
    const updatedUser: AuthUser = {
      id: user?.id ?? `${role}-${Date.now()}`,
      email: user?.email ?? (role === 'student' ? 'anhnm.23itb@vku.udn.vn' : 'baotq@vku.udn.vn'),
      fullName:
        profilePatch?.fullName ??
        (onboardingDraft.fullName ||
          user?.fullName ||
          (role === 'student' ? 'Nguyễn Minh Anh' : 'ThS. Trần Quốc Bảo')),
      role,
      avatarUrl: profilePatch?.avatarUrl ?? onboardingDraft.avatarUri ?? user?.avatarUrl,
      school:
        profilePatch?.school ??
        (onboardingDraft.school || user?.school || 'Trường ĐH CNTT & TT Việt - Hàn (VKU)'),
      studentCode: profilePatch?.studentCode ?? (onboardingDraft.studentCode || user?.studentCode),
      department: profilePatch?.department ?? (onboardingDraft.department || user?.department),
      phone: profilePatch?.phone ?? (onboardingDraft.phone || user?.phone),
      createdAt: user?.createdAt ?? new Date().toISOString(),
    };

    useMockDbStore.getState().updateUser(updatedUser.id, {
      fullName: updatedUser.fullName,
      role: updatedUser.role,
      school: updatedUser.school,
      studentCode: updatedUser.studentCode,
      department: updatedUser.department,
      phone: updatedUser.phone,
      avatarUrl: updatedUser.avatarUrl,
    });

    const next: PersistedSession = {
      user: updatedUser,
      accessToken: accessToken ?? 'mock-token',
      hasSeenIntro: true,
      hasCompletedOnboarding: true,
    };
    set({ ...next, onboardingDraft: INITIAL_DRAFT });
    await persistSession(next);
  },

  switchDemoRole: async (role) => {
    const target = useMockDbStore.getState().users.find((u) => u.role === role);
    if (!APP_CONFIG.useMockApi || !target) return;
    const authUser: AuthUser = {
      id: target.id,
      email: target.email,
      fullName: target.fullName,
      role: target.role,
      school: target.school,
      studentCode: target.studentCode,
      department: target.department,
      phone: target.phone,
      avatarUrl: target.avatarUrl,
      createdAt: new Date().toISOString(),
    };
    await get().setSession(authUser, `mock-access-${target.id}`, true);
  },

  updateCurrentUser: async (patch) => {
    const state = get();
    if (!state.user) return;
    if (!APP_CONFIG.useMockApi) {
      const { data } = await apiClient.patch<ApiResponse<AuthUser>>('/users/me', patch);
      if (get().user?.id === data.id) set({ user: data });
      return;
    }
    const nextUser = { ...state.user, ...patch };
    useMockDbStore.getState().updateUser(nextUser.id, patch);
    set({ user: nextUser });
    await persistSession({
      user: nextUser,
      accessToken: state.accessToken,
      hasSeenIntro: state.hasSeenIntro,
      hasCompletedOnboarding: state.hasCompletedOnboarding,
    });
  },

  logout: async () => {
    if (!APP_CONFIG.useMockApi) {
      await pending;
      await apiClient.post('/auth/logout', await refreshBody(), { token: null });
      await clearCredentials();
    }
    const next: PersistedSession = {
      user: null,
      accessToken: null,
      hasSeenIntro: true,
      hasCompletedOnboarding: false,
    };
    set({ ...next, onboardingDraft: INITIAL_DRAFT });
    await persistSession(next);
  },
}));

useAuthStore.subscribe(({ user }, previous) => {
  if (previous.user?.id === user?.id) return;
  if (previous.user && !APP_CONFIG.useMockApi) {
    try {
      cleanLessons(previous.user.id);
    } catch {
      console.warn('offline_cleanup_failed');
    }
  }
  queryClient.clear();
  useAssignmentFlowStore.setState({ essayDrafts: {}, capturedPages: [], lastQuizResult: null });
  if (APP_CONFIG.useMockApi && user?.role === 'student')
    useMockDbStore.getState().selectStudent(user.id);
});

const web = Platform.OS === 'web';
const key = STORAGE_KEYS.REFRESH_TOKEN;
async function refreshBody() {
  return web ? {} : { refreshToken: await SecureStore.getItemAsync(key) };
}

export async function clearCredentials() {
  useAuthStore.setState({
    offlineId: undefined,
    user: null,
    accessToken: null,
    hasCompletedOnboarding: false,
    onboardingDraft: INITIAL_DRAFT,
  });
  if (!web) {
    await SecureStore.deleteItemAsync(key);
    await SecureStore.deleteItemAsync('lessonOwner');
  }
}

export async function acceptSession(session: AuthSession) {
  if (!web && !APP_CONFIG.useMockApi) {
    if (!session.tokens.refreshToken) throw new Error('Missing session');
    await SecureStore.setItemAsync(key, session.tokens.refreshToken);
    await SecureStore.setItemAsync('lessonOwner', session.user.id);
  }
  await useAuthStore.getState().setSession(session.user, session.tokens.accessToken, true);
}

let pending: Promise<string | null> | undefined;
async function rotate() {
  const body = await refreshBody();
  if (!web && !body.refreshToken) return null;
  try {
    const { data } = await apiClient.post<ApiResponse<AuthSession>>('/auth/refresh', body, {
      token: null,
    });
    const previous = useAuthStore.getState().user;
    await acceptSession(data);
    return previous && previous.id !== data.user.id ? null : data.tokens.accessToken;
  } catch (e) {
    if (!(e instanceof HttpClientError) || e.status !== 401) throw e;
    await clearCredentials();
    return null;
  }
}
function refreshSession() {
  pending ??= rotate().finally(() => {
    pending = undefined;
  });
  return pending;
}
configureSessionTransport(
  () => useAuthStore.getState().accessToken,
  refreshSession,
  () => useAuthStore.getState().user?.id,
);
