import { useAuthStore } from '@/store/useAuthStore';
import { canEnter } from '@/utils/access';
import { ROUTES } from '@/constants/routes';
import { Redirect, Stack } from 'expo-router';

export default function SharedLayout() {
  const { hydrated, user } = useAuthStore();
  if (!hydrated) return null;
  if (!canEnter(user?.role)) return <Redirect href={ROUTES.AUTH.SPLASH} />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#f8fafc' },
      }}
    />
  );
}
