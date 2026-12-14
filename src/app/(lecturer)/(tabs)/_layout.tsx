import { Tabs } from 'expo-router';
import { BookOpen, CheckSquare, Home, MessageSquare, User } from 'lucide-react-native';

import { NetHocColors } from '@/constants/theme';

/**
 * Lecturer 5 Bottom Tabs matching Figma `UI (Fixed Test)`:
 * Trang chủ (F051) · Lớp học (F052) · Chấm bài (F077) · Tin nhắn (F087) · Tài khoản (F101)
 */
export default function LecturerTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: NetHocColors.primary,
        tabBarInactiveTintColor: NetHocColors.textSecondary,
        tabBarStyle: {
          backgroundColor: NetHocColors.surface,
          borderTopColor: NetHocColors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="classes"
        options={{
          title: 'Lớp học',
          tabBarIcon: ({ color, size }) => <BookOpen size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="grading"
        options={{
          title: 'Chấm bài',
          tabBarIcon: ({ color, size }) => <CheckSquare size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Tin nhắn',
          tabBarIcon: ({ color, size }) => <MessageSquare size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Tài khoản',
          tabBarIcon: ({ color, size }) => <User size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
