import { Reading } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { Minimize2, Pause, Play, RotateCcw, RotateCw } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';

/**
 * F025 — Video player – ngang (Hiện điều khiển · Ẩn điều khiển tự động · Chạm để hiện)
 */
export default function VideoLandscapeScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Reading />;
}
function DemoScreen() {
  const [controlsVisible, setControlsVisible] = useState(true);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!controlsVisible) return;
    const timer = setTimeout(() => setControlsVisible(false), 3200);
    return () => clearTimeout(timer);
  }, [controlsVisible]);

  return (
    <Pressable
      onPress={() => setControlsVisible((v) => !v)}
      className="flex-1 bg-[#020617]">
      <SafeAreaView className="flex-1">
        <View className="flex-1 justify-between px-6 py-4">
        {controlsVisible ? (
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-[15px] font-bold text-white">
                Bài 02: Thiết kế Component & Variants
              </Text>
              <Text className="text-[12px] text-slate-300">Chế độ toàn màn hình (F025)</Text>
            </View>
            <Pressable
              onPress={() => router.back()}
              className="flex-row items-center gap-1.5 rounded-[10px] bg-white/15 px-3 py-2">
              <Minimize2 size={16} color={NetHocColors.white} />
              <Text className="text-[12px] font-semibold text-white">Thu nhỏ</Text>
            </Pressable>
          </View>
        ) : (
          <View />
        )}

        <View className="items-center justify-center">
          {controlsVisible ? (
            <View className="flex-row items-center gap-8">
              <Pressable className="h-12 w-12 items-center justify-center rounded-full bg-white/15">
                <RotateCcw size={22} color={NetHocColors.white} />
              </Pressable>
              <Pressable
                onPress={() => setPlaying((p) => !p)}
                className="h-16 w-16 items-center justify-center rounded-full bg-primary">
                {playing ? (
                  <Pause size={30} color={NetHocColors.white} />
                ) : (
                  <Play size={30} color={NetHocColors.white} />
                )}
              </Pressable>
              <Pressable className="h-12 w-12 items-center justify-center rounded-full bg-white/15">
                <RotateCw size={22} color={NetHocColors.white} />
              </Pressable>
            </View>
          ) : (
            <Text className="rounded-full bg-black/50 px-4 py-1.5 text-[12px] text-white/75">
              Đang phát toàn màn hình · Chạm để hiện điều khiển
            </Text>
          )}
        </View>

        {controlsVisible ? (
          <View className="gap-2">
            <View className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
              <View className="h-full w-2/5 rounded-full bg-primary" />
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-[12px] font-semibold text-white">01:40 / 09:00</Text>
              <Text className="text-[12px] text-slate-300">Phụ đề: Tiếng Việt · 1.0x</Text>
            </View>
          </View>
        ) : (
          <View />
        )}
        </View>
      </SafeAreaView>
    </Pressable>
  );
}
