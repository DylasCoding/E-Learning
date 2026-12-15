import { useMutation } from '@tanstack/react-query';
import { queryClient } from '@/services/api/query';
import { authService } from '../services/authService';

export function useLogin() {
  return useMutation({ mutationFn: authService.login, onSuccess: () => queryClient.removeQueries() });
}
