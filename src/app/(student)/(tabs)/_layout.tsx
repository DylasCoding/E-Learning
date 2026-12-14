import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { NetHocTabBar } from '@/components/layout';

type TabBarRenderer = NonNullable<ComponentProps<typeof Tabs>['tabBar']>;
const renderTabBar: TabBarRenderer = (props) => <NetHocTabBar {...props} />;

/**
 * Student 5 Bottom Tabs matching Figma `UI (Fixed Test)`:
 * Trang chủ (F013) · Lớp học (F014) · Bài tập (F031) · Tin nhắn (F087) · Cá nhân (F094)
 */
export default function StudentTabsLayout() {
  return (
    <Tabs
      tabBar={renderTabBar}
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        lazy: false,
        freezeOnBlur: true,
        animation: 'none',
      }}>
      <Tabs.Screen name="index" options={{ title: 'Trang chủ' }} />
      <Tabs.Screen name="classes" options={{ title: 'Lớp học' }} />
      <Tabs.Screen name="assignments" options={{ title: 'Bài tập' }} />
      <Tabs.Screen name="messages" options={{ title: 'Tin nhắn' }} />
      <Tabs.Screen name="profile" options={{ title: 'Cá nhân' }} />
    </Tabs>
  );
}
