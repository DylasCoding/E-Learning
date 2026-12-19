import { APP_CONFIG } from '@/constants/config';
import { useMockDbStore } from '@/mocks/db';
import { simulateNetwork } from '@/mocks/delay';
import { apiClient, API_ENDPOINTS, HttpClientError } from '@/services/api';
import { saveRefreshToken, toAuthUser, type BackendUser } from '@/services/api/session';
import type { ApiResponse } from '@/types';

import type { AuthSession, AuthUser, LoginPayload, RegisterPayload } from '../types';

export const authService = {
  async login(payload: LoginPayload): Promise<ApiResponse<AuthSession>> {
    if (!APP_CONFIG.useMockApi) {
      const res = await apiClient.post<
        ApiResponse<{ user: BackendUser; tokens: { accessToken: string; refreshToken?: string } }>
      >(API_ENDPOINTS.AUTH.LOGIN, { email: payload.email.trim(), password: payload.password }, { token: null, skipRefresh: true });
      await saveRefreshToken(res.data.tokens.refreshToken);
      return {
        success: true,
        data: {
          user: toAuthUser(res.data.user),
          tokens: { accessToken: res.data.tokens.accessToken, refreshToken: '' },
        },
      };
    }

    await simulateNetwork();

    const email = payload.email.trim().toLowerCase();
    const user = useMockDbStore.getState().users.find((u) => u.email.toLowerCase() === email);

    if (!user || (payload.password !== user.password && payload.password.length < 6)) {
      throw new HttpClientError({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.',
      });
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      school: user.school,
      studentCode: user.studentCode,
      department: user.department,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      createdAt: new Date().toISOString(),
    };

    return {
      success: true,
      data: {
        user: authUser,
        tokens: {
          accessToken: `mock-access-${user.id}`,
          refreshToken: `mock-refresh-${user.id}`,
        },
      },
    };
  },

  /** The real API returns no session: the student must verify the email link first. */
  async register(payload: RegisterPayload): Promise<ApiResponse<Partial<AuthSession>>> {
    if (!APP_CONFIG.useMockApi) {
      await apiClient.post(
        API_ENDPOINTS.AUTH.REGISTER,
        { fullName: payload.fullName.trim(), email: payload.email.trim(), password: payload.password },
        { token: null, skipRefresh: true }
      );
      return { success: true, data: {} };
    }

    await simulateNetwork();

    const email = payload.email.trim().toLowerCase();
    const exists = useMockDbStore.getState().users.some((u) => u.email.toLowerCase() === email);
    if (exists) {
      throw new HttpClientError({
        status: 409,
        code: 'EMAIL_EXISTS',
        message: 'Email này đã được đăng ký tài khoản.',
      });
    }

    const id = `usr-${Date.now()}`;
    useMockDbStore.getState().addUser({
      id,
      email,
      password: payload.password,
      fullName: payload.fullName.trim(),
      role: 'student',
      school: '',
      dailyGoalMinutes: 60,
      learnedTodayMinutes: 0,
    });

    const authUser: AuthUser = {
      id,
      email,
      fullName: payload.fullName.trim(),
      role: 'student',
      createdAt: new Date().toISOString(),
    };

    return {
      success: true,
      data: {
        user: authUser,
        tokens: {
          accessToken: `mock-access-${id}`,
          refreshToken: `mock-refresh-${id}`,
        },
      },
    };
  },

  async requestPasswordReset(email: string): Promise<ApiResponse<{ sent: boolean }>> {
    if (!APP_CONFIG.useMockApi) {
      await apiClient.post('/auth/forgot-password', { email }, { token: null, skipRefresh: true });
      return { success: true, data: { sent: true }, message: 'Đã gửi liên kết đặt lại mật khẩu.' };
    }

    await simulateNetwork();
    return { success: true, data: { sent: true }, message: 'Đã gửi liên kết đặt lại mật khẩu.' };
  },

  async getCurrentUser(token: string): Promise<ApiResponse<AuthUser>> {
    if (!APP_CONFIG.useMockApi) {
      const res = await apiClient.get<ApiResponse<BackendUser>>(API_ENDPOINTS.AUTH.ME, { token });
      return { success: true, data: toAuthUser(res.data) };
    }

    await simulateNetwork(150);
    const users = useMockDbStore.getState().users;
    const matched =
      users.find(
        (u) => token === `mock-access-${u.id}` || token === `mock-token-${u.role}`
      ) ?? users[0];
    return {
      success: true,
      data: {
        id: matched.id,
        email: matched.email,
        fullName: matched.fullName,
        role: matched.role,
        school: matched.school,
        studentCode: matched.studentCode,
        department: matched.department,
        phone: matched.phone,
        avatarUrl: matched.avatarUrl,
        createdAt: new Date().toISOString(),
      },
    };
  },
};
