import { apiClient, API_ENDPOINTS } from '@/services/api';
import type { ApiResponse } from '@/types';

import type { AuthSession, AuthUser, LoginPayload, RegisterPayload } from '../types';

export const authService = {
  login: (payload: LoginPayload) =>
    apiClient.post<ApiResponse<AuthSession>>(API_ENDPOINTS.AUTH.LOGIN, payload),

  register: (payload: RegisterPayload) =>
    apiClient.post<ApiResponse<AuthSession>>(API_ENDPOINTS.AUTH.REGISTER, payload),

  getCurrentUser: (token: string) =>
    apiClient.get<ApiResponse<AuthUser>>(API_ENDPOINTS.AUTH.ME, { token }),
};
