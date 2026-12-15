import { useAuthStore } from '@/store/useAuthStore';
import { canEnter } from '@/utils/access';
import { ROUTES } from '@/constants/routes';
import { Redirect, Stack, usePathname } from 'expo-router';

export default function LecturerRootLayout() {
  const { hydrated, user } = useAuthStore();
  const path = usePathname();
  if (!hydrated) return null;
  if (user?.role === 'student' && ['/profile','/classes','/messages'].includes(path)) {
    return <Redirect href={(`/(student)/(tabs)${path}`) as never} />;
  }
  if (user?.role === 'student' && /^\/class\/[^/]+$/.test(path) && !['/class/join','/class/create','/class/create-success','/class/leave-approvals','/class/join-qr'].includes(path)) {
    return <Redirect href={(`/(student)${path}`) as never} />;
  }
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
