import { useAuthStore } from '@/store/useAuthStore';
import { canEnter } from '@/utils/access';
import { ROUTES } from '@/constants/routes';
import { Redirect, Stack } from 'expo-router';

export default function LecturerRootLayout() {
  const { hydrated, user } = useAuthStore();
  if (!hydrated) return null;
  if (!canEnter(user?.role, 'lecturer')) return <Redirect href={ROUTES.AUTH.SPLASH} />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#f8fafc' },
      }}
    />
  );
}
