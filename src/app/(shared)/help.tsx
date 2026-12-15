import { SettingsView } from '@/features/profile';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { ChevronDown, ChevronUp, Headphones } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';

const FAQS = [
  {
    q: 'Làm sao để tham gia lớp học mới bằng mã?',
    a: 'Mở tab Lớp học → nhấn "+ Tham gia lớp" → nhập mã 6 ký tự hoặc quét mã QR do giảng viên cung cấp.',
  },
  {
    q: 'Tôi có thể xem bài giảng khi không có mạng không?',
    a: 'Có. Nhấn biểu tượng tải xuống ở danh sách bài học để lưu bài về máy và xem trong mục Bài học đã tải (offline).',
  },
  {
    q: 'Làm sao gửi đơn xin nghỉ học cho giảng viên?',
    a: 'Vào mục Điểm danh của tôi trong lớp học → chọn "Gửi đơn xin nghỉ" và theo dõi trạng thái phê duyệt trực tiếp.',
  },
];

/**
 * F100 — Trợ giúp và hỗ trợ
 */
export default function HelpScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <SettingsView mode="support" />;
}
function DemoScreen() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Trợ giúp và hỗ trợ" />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <View className="gap-2">
          <Text className="text-[15px] font-bold text-ink-primary">Câu hỏi thường gặp</Text>
          {FAQS.map((item, idx) => {
            const expanded = openIdx === idx;
            return (
              <Card key={item.q} padded={false} className="overflow-hidden">
                <Pressable
                  onPress={() => setOpenIdx(expanded ? null : idx)}
                  className="flex-row items-center justify-between gap-3 p-4">
                  <Text className="flex-1 text-[14px] font-semibold text-ink-primary">
                    {item.q}
                  </Text>
                  {expanded ? (
                    <ChevronUp size={18} color={NetHocColors.primary} />
                  ) : (
                    <ChevronDown size={18} color={NetHocColors.textSecondary} />
                  )}
                </Pressable>
                {expanded ? (
                  <View className="border-t border-border px-4 pb-4 pt-3">
                    <Text className="text-[13px] leading-[20px] text-ink-secondary">{item.a}</Text>
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>

        <Card className="gap-3">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
              <Headphones size={22} color={NetHocColors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-bold text-ink-primary">Cần hỗ trợ trực tiếp?</Text>
              <Text className="text-[12px] text-ink-secondary">
                Đội ngũ Nét Học phản hồi trong vòng 24 giờ làm việc.
              </Text>
            </View>
          </View>
          <Button
            label="Gửi yêu cầu hỗ trợ"
            size="md"
            onPress={() => router.push(ROUTES.SHARED.SUPPORT_FORM)}
          />
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}
