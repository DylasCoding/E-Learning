import { SettingsView } from '@/features/profile';
import { APP_CONFIG } from '@/constants/config';
import { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Card } from '@/components/ui';

/**
 * F098 — Cài đặt thông báo
 */
export default function NotificationSettingsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <SettingsView mode="notifications" />;
}
function DemoScreen() {
  const [prefs, setPrefs] = useState({
    deadlines: true,
    classPosts: true,
    grades: true,
    messages: true,
    reminders: false,
  });

  const toggle = (key: keyof typeof prefs) =>
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));

  const rows: { key: keyof typeof prefs; title: string; desc: string }[] = [
    {
      key: 'deadlines',
      title: 'Nhắc hạn nộp bài tập',
      desc: 'Thông báo trước 24 giờ và 2 giờ khi sắp đến hạn.',
    },
    {
      key: 'classPosts',
      title: 'Thông báo mới từ lớp học',
      desc: 'Khi giảng viên đăng bài viết hoặc tài liệu mới.',
    },
    {
      key: 'grades',
      title: 'Điểm số & Nhận xét',
      desc: 'Cập nhật ngay khi giảng viên chấm và trả bài.',
    },
    {
      key: 'messages',
      title: 'Tin nhắn & Hỏi đáp',
      desc: 'Tin nhắn 1-1, chat nhóm lớp và phản hồi câu hỏi.',
    },
    {
      key: 'reminders',
      title: 'Nhắc mục tiêu học mỗi ngày',
      desc: 'Nhắc nhẹ vào 20:00 nếu chưa đạt mục tiêu phút học.',
    },
  ];

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Cài đặt thông báo" />

      <ScrollView className="flex-1 px-5 pt-4" contentContainerStyle={{ paddingBottom: 32 }}>
        <Card padded={false} className="overflow-hidden">
          {rows.map((item, idx) => (
            <View key={item.key}>
              {idx > 0 ? <View className="h-px bg-border" /> : null}
              <View className="flex-row items-center justify-between gap-3 px-4 py-3.5">
                <View className="flex-1 gap-0.5">
                  <Text className="text-[14px] font-semibold text-ink-primary">{item.title}</Text>
                  <Text className="text-[12px] text-ink-secondary">{item.desc}</Text>
                </View>
                <Switch value={prefs[item.key]} onValueChange={() => toggle(item.key)} />
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}
