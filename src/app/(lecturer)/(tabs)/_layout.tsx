import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { NetHocTabBar } from '@/components/layout';

type TabBarRenderer = NonNullable<ComponentProps<typeof Tabs>['tabBar']>;
const renderTabBar: TabBarRenderer = (props) => <NetHocTabBar {...props} />;

/**
 * Lecturer 5 Bottom Tabs matching Figma `UI (Fixed Test)`:
 * Trang chủ (F051) · Lớp học (F052) · Chấm bài (F077) · Tin nhắn (F087) · Tài khoản (F101)
 */
export default function LecturerTabsLayout() {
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
      <Tabs.Screen name="grading" options={{ title: 'Chấm bài' }} />
      <Tabs.Screen name="messages" options={{ title: 'Tin nhắn' }} />
      <Tabs.Screen name="profile" options={{ title: 'Tài khoản' }} />
    </Tabs>
  );
}
