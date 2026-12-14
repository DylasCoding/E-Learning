import { Redirect } from 'expo-router';

import { ROUTES } from '@/constants/routes';

export default function IndexGate() {
  return <Redirect href={ROUTES.AUTH.SPLASH} />;
}
