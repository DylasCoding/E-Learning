import { Tabs } from 'expo-router';

import { NetHocTabBar } from '@/components/layout';

/**
 * Lecturer 5 Bottom Tabs matching Figma `UI (Fixed Test)`:
 * Trang chủ (F051) · Lớp học (F052) · Chấm bài (F077) · Tin nhắn (F087) · Tài khoản (F101)
 */
export default function LecturerTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <NetHocTabBar {...props} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Trang chủ' }} />
      <Tabs.Screen name="classes" options={{ title: 'Lớp học' }} />
      <Tabs.Screen name="grading" options={{ title: 'Chấm bài' }} />
      <Tabs.Screen name="messages" options={{ title: 'Tin nhắn' }} />
      <Tabs.Screen name="profile" options={{ title: 'Tài khoản' }} />
    </Tabs>
  );
}
