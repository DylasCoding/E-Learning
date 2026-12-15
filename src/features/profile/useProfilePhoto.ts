import { useMutation, useQuery } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import * as Picker from 'expo-image-picker';
import { Platform } from 'react-native';
import { APP_CONFIG } from '@/constants/config';
import { apiClient } from '@/services/api/client';
import { keys, queryClient } from '@/services/api/query';
import { uploadAttachment } from '@/services/storage/upload';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiResponse } from '@/types';

export function useProfilePhoto() {
  const owner = useAuthStore((s) => s.user?.id);
  const queryKey = [...keys.account(owner ?? ''), 'avatar'];
  const photo = useQuery({
    queryKey,
    enabled: !!owner && !APP_CONFIG.useMockApi,
    staleTime: 240000,
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ id: string }[]>>(
        '/files/avatar/' + owner + '/list',
      );
      if (!data[0]) return null;
      const file = await apiClient.post<ApiResponse<{ path: string }>>(
        '/files/' + data[0].id + '/ticket',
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
    },
  });
  const upload = useMutation({
    mutationFn: async (camera: boolean) => {
      if (!owner || APP_CONFIG.useMockApi) throw Error('Session required');
      const options: Picker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      };
      if (
        camera &&
        Platform.OS !== 'web' &&
        !(await Picker.requestCameraPermissionsAsync()).granted
      )
        return 'denied';
      const result = camera
        ? await Picker.launchCameraAsync(options)
        : await Picker.launchImageLibraryAsync(options);
      if (result.canceled) return 'cancelled';
      const image = result.assets[0];
      if ((image.fileSize ?? 0) > 2 * 1024 * 1024 || useAuthStore.getState().user?.id !== owner)
        throw Error('Invalid upload');
      const form = new FormData();
      form.append(
        'file',
        image.file ??
          ({
            uri: image.uri,
            name: image.fileName ?? 'photo.jpg',
            type: image.mimeType ?? 'image/jpeg',
          } as unknown as Blob),
      );
      await uploadAttachment(
        { kind: 'avatar', resourceId: owner, requestId: Crypto.randomUUID() },
        form,
        useAuthStore.getState,
      );
      await queryClient.invalidateQueries({ queryKey });
      return 'saved';
    },
  });
  return { photo, upload };
}
