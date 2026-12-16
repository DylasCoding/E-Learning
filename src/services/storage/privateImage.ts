import { APP_CONFIG } from '@/constants/config';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiResponse } from '@/types';

export async function privateImage(id: string, owner?: string) {
  const file = await apiClient.post<ApiResponse<{ path: string }>>(
    '/files/' + id + '/ticket',
    {},
  );
  const { accessToken, user } = useAuthStore.getState();
  if (user?.id !== owner || !accessToken) throw Error('Session changed');
  const response = await fetch(APP_CONFIG.apiBaseUrl + file.data.path, {
    headers: { Authorization: 'Bearer ' + accessToken },
  });
  if (!response.ok) throw Error('Image unavailable');
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error('Image unavailable'));
    reader.readAsDataURL(blob);
  });
}
