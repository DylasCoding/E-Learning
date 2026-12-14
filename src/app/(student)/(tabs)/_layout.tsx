import { Tabs } from 'expo-router';
import { BookOpen, ClipboardList, Home, MessageSquare, User } from 'lucide-react-native';

import { NetHocColors } from '@/constants/theme';

/**
 * Student 5 Bottom Tabs matching Figma `UI (Fixed Test)`:
 * Trang chủ (F013) · Lớp học (F014) · Bài tập (F031) · Tin nhắn (F087) · Cá nhân (F094)
 */
export default function StudentTabsLayout() {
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
        name="assignments"
        options={{
          title: 'Bài tập',
          tabBarIcon: ({ color, size }) => <ClipboardList size={size - 2} color={color} />,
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
          title: 'Cá nhân',
          tabBarIcon: ({ color, size }) => <User size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
