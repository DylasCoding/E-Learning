import '@/global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AppProviders } from '@/providers/AppProviders';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <AppProviders>
        <Stack screenOptions={{ headerShown: false }} />
      </AppProviders>
    </>
  );
}
