import { SettingsView } from '@/features/profile';
import { APP_CONFIG } from '@/constants/config';
import { Database, Globe, RotateCcw, Trash2, Wifi } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Badge, Button, Card } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore, type DevScenario } from '@/mocks';
import { useDevScenarioStore, useToastStore } from '@/store';
import { cn } from '@/utils';

const SCENARIOS: { key: DevScenario; label: string }[] = [
  { key: 'normal', label: 'Bình thường' },
  { key: 'slow', label: 'Đang tải (Slow)' },
  { key: 'empty', label: 'Rỗng dữ liệu' },
  { key: 'error', label: 'Lỗi server' },
  { key: 'offline', label: 'Ngoại tuyến' },
];

/**
 * F097 — Cài đặt (gồm xóa cache TOAST — cache & Dev Scenario Switcher cho Mock API)
 */
export default function SettingsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <SettingsView mode="settings" />;
}
function DemoScreen() {
  const [wifiOnly, setWifiOnly] = useState(true);
  const [autoPlay, setAutoPlay] = useState(true);

  const scenario = useDevScenarioStore((s) => s.scenario);
  const setScenario = useDevScenarioStore((s) => s.setScenario);
  const resetDb = useMockDbStore((s) => s.resetDb);
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Cài đặt" />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <Card className="gap-4">
          <Text className="text-[14px] font-bold text-ink-primary">Học tập & Media</Text>

          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 flex-row items-center gap-3">
              <Wifi size={18} color={NetHocColors.primary} />
              <View className="flex-1">
                <Text className="text-[14px] font-medium text-ink-primary">
                  Chỉ tải bài học qua Wi-Fi
                </Text>
                <Text className="text-[12px] text-ink-secondary">Tiết kiệm dữ liệu di động 4G/5G</Text>
              </View>
            </View>
            <Switch value={wifiOnly} onValueChange={setWifiOnly} />
          </View>

          <View className="h-px bg-border" />

          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 flex-row items-center gap-3">
              <Globe size={18} color={NetHocColors.primary} />
              <View className="flex-1">
                <Text className="text-[14px] font-medium text-ink-primary">
                  Tự động chuyển bài tiếp theo
                </Text>
                <Text className="text-[12px] text-ink-secondary">Ngôn ngữ: Tiếng Việt</Text>
              </View>
            </View>
            <Switch value={autoPlay} onValueChange={setAutoPlay} />
          </View>
        </Card>

        <Card className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-bold text-ink-primary">Bộ nhớ đệm & Offline</Text>
            <Badge label="128 MB" tone="neutral" />
          </View>
          <Button
            label="Xóa bộ nhớ đệm (128 MB)"
            variant="secondary"
            size="md"
            leftIcon={<Trash2 size={17} color={NetHocColors.error} />}
            onPress={() => showPreset('cache')}
          />
        </Card>

        {/* Dev Scenario Switcher to easily test every Figma Loading/Empty/Error/Offline state */}
        <Card className="gap-3 border-primary/25 bg-primary-soft/20">
          <View className="flex-row items-center gap-2">
            <Database size={16} color={NetHocColors.primary} />
            <Text className="text-[14px] font-bold text-ink-primary">
              Chế độ giả lập API (Demo Figma States)
            </Text>
          </View>
          <Text className="text-[12px] text-ink-secondary">
            Chuyển nhanh trạng thái để kiểm tra các màn hình Đang tải / Rỗng / Lỗi / Ngoại tuyến.
          </Text>

          <View className="flex-row flex-wrap gap-2">
            {SCENARIOS.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => {
                  setScenario(item.key);
                  showToast(`Chế độ giả lập: ${item.label}`, 'info');
                }}
                className={cn(
                  'rounded-full px-3 py-1.5',
                  scenario === item.key ? 'bg-primary' : 'border border-border bg-surface'
                )}>
                <Text
                  className={cn(
                    'text-[12px] font-semibold',
                    scenario === item.key ? 'text-white' : 'text-ink-secondary'
                  )}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Button
            label="Khôi phục dữ liệu mẫu ban đầu"
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw size={15} color={NetHocColors.primary} />}
            onPress={() => {
              resetDb();
              setScenario('normal');
              showToast('Đã khôi phục dữ liệu mẫu ban đầu', 'success');
            }}
          />
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}
