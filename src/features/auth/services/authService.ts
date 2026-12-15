import { APP_CONFIG } from '@/constants/config';
import { useMockDbStore } from '@/mocks/db';
import { simulateNetwork } from '@/mocks/delay';
import { apiClient, API_ENDPOINTS, HttpClientError } from '@/services/api';
import type { ApiResponse } from '@/types';

import type { AuthSession, AuthUser, LoginPayload, RegisterPayload } from '../types';

export const authService = {
  async login(payload: LoginPayload): Promise<ApiResponse<AuthSession>> {
    if (!APP_CONFIG.useMockApi) {
      return apiClient.post<ApiResponse<AuthSession>>(API_ENDPOINTS.AUTH.LOGIN, payload);
    }

    await simulateNetwork();

    const email = payload.email.trim().toLowerCase();
    const user = useMockDbStore.getState().users.find((u) => u.email.toLowerCase() === email);

    if (!user || payload.password !== user.password) {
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

  async register(payload: RegisterPayload): Promise<ApiResponse<AuthSession | {verificationRequired:boolean}>> {
    if (!APP_CONFIG.useMockApi) {
      return apiClient.post<ApiResponse<{verificationRequired:boolean}>>(API_ENDPOINTS.AUTH.REGISTER, payload);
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

  async requestPasswordReset(email: string): Promise<ApiResponse<{ accepted: boolean }>> {
    if (!APP_CONFIG.useMockApi) {
      return apiClient.post<ApiResponse<{ accepted: boolean }>>('/auth/forgot-password', { email });
    }

    await simulateNetwork();
    return { success: true, data: { accepted: true }, message: 'Đã gửi liên kết đặt lại mật khẩu.' };
  },

  async getCurrentUser(token: string): Promise<ApiResponse<AuthUser>> {
    if (!APP_CONFIG.useMockApi) {
      return apiClient.get<ApiResponse<AuthUser>>(API_ENDPOINTS.AUTH.ME, { token });
    }

    await simulateNetwork(150);
    const users = useMockDbStore.getState().users;
    const matched =
      users.find(
        (u) => token === `mock-access-${u.id}`
      );
    if (!matched) throw new HttpClientError({ status: 401, code: 'INVALID_SESSION', message: 'Phiên hết hạn' });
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
