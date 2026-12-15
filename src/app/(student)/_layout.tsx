import { useAuthStore } from '@/store/useAuthStore';
import { canEnter } from '@/utils/access';
import { ROUTES } from '@/constants/routes';
import { Redirect, Stack, usePathname } from 'expo-router';

export default function StudentRootLayout() {
  const { hydrated, user } = useAuthStore();
  const path = usePathname();
  if (!hydrated) return null;
  if (user?.role === 'lecturer' && ['/profile','/classes','/messages'].includes(path)) {
    return <Redirect href={(`/(lecturer)/(tabs)${path}`) as never} />;
  }
  if (user?.role === 'lecturer' && /^\/class\/[^/]+$/.test(path) && !['/class/join','/class/create','/class/create-success','/class/leave-approvals','/class/join-qr'].includes(path)) {
    return <Redirect href={(`/(lecturer)${path}`) as never} />;
  }
  if (!canEnter(user?.role, 'student')) return <Redirect href={ROUTES.AUTH.SPLASH} />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#f8fafc' },
      }}
    />
  );
}
