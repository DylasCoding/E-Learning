import { create } from 'zustand';

import { APP_CONFIG } from '@/constants/config';
import type { AuthUser } from '@/features/auth';
import { useMockDbStore, type UserRole } from '@/mocks/db';
import { api, registerSessionBridge } from '@/services/api';
import { revokeSession, rotateSession, toAuthUser, type BackendUser } from '@/services/api/session';
import { appStorage, STORAGE_KEYS } from '@/services/storage';

export interface OnboardingDraft {
  role: UserRole | null;
  school: string;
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
    try {
      const raw = await appStorage.getItem(STORAGE_KEYS.SESSION);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedSession>;
        set({
          user: parsed.user ?? null,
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
    const role = onboardingDraft.role ?? user?.role ?? 'student';
    const updatedUser: AuthUser = {
      id: user?.id ?? `${role}-${Date.now()}`,
      email: user?.email ?? (role === 'student' ? 'anhnm.23itb@vku.udn.vn' : 'baotq@vku.udn.vn'),
      fullName:
        profilePatch?.fullName ??
        (onboardingDraft.fullName || user?.fullName || (role === 'student' ? 'Nguyễn Minh Anh' : 'ThS. Trần Quốc Bảo')),
      role,
      avatarUrl: profilePatch?.avatarUrl ?? onboardingDraft.avatarUri ?? user?.avatarUrl,
      school: profilePatch?.school ?? (onboardingDraft.school || user?.school || 'Trường ĐH CNTT & TT Việt - Hàn (VKU)'),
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
    if (!target) return;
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
    await get().setSession(authUser, `mock-token-${role}`, true);
  },

  updateCurrentUser: async (patch) => {
    const state = get();
    if (!state.user) return;
    let nextUser = { ...state.user, ...patch };
    if (!APP_CONFIG.useMockApi) {
      const body: Record<string, string> = {};
      if (patch.fullName) body.fullName = patch.fullName.trim();
      if (patch.phone !== undefined) body.phone = patch.phone.trim();
      if (patch.department !== undefined) body.department = patch.department.trim();
      if (patch.studentCode !== undefined && state.user.role === 'student')
        body.studentCode = patch.studentCode.trim();
      if (patch.school && patch.school !== state.user.school) body.schoolRequest = patch.school.trim();
      if (Object.keys(body).length) {
        const saved = toAuthUser(await api.patch<BackendUser>('/users/me', body));
        nextUser = { ...nextUser, ...saved, avatarUrl: nextUser.avatarUrl };
      }
    }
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
    if (!APP_CONFIG.useMockApi) await revokeSession();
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

// Lets the HTTP client attach the bearer token and rotate it when it expires (10 minutes).
registerSessionBridge({
  getAccessToken: () => useAuthStore.getState().accessToken,
  refresh: async () => {
    const rotated = await rotateSession();
    if (!rotated) return null;
    const state = useAuthStore.getState();
    const user = state.user ? { ...state.user, ...rotated.user, avatarUrl: state.user.avatarUrl } : rotated.user;
    useAuthStore.setState({ accessToken: rotated.accessToken, user });
    await persistSession({
      user,
      accessToken: rotated.accessToken,
      hasSeenIntro: state.hasSeenIntro,
      hasCompletedOnboarding: state.hasCompletedOnboarding,
    });
    return rotated.accessToken;
  },
  onExpired: () => {
    void useAuthStore.getState().logout();
  },
});
