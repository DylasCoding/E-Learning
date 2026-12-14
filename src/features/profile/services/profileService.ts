import { apiClient, API_ENDPOINTS } from '@/services/api';
import type { ApiResponse } from '@/types';

import type { LearningStats, UserProfile } from '../types';

export const profileService = {
  getProfile: (token: string) =>
    apiClient.get<ApiResponse<UserProfile>>(API_ENDPOINTS.PROFILE.ME, { token }),

  getLearningStats: (token: string) =>
    apiClient.get<ApiResponse<LearningStats>>(API_ENDPOINTS.PROFILE.PROGRESS, { token }),
};
