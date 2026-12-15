import { LearningView , MOCK_CLASS_GRADES } from '@/features/grades';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge } from '@/components/ui';

/**
 * F046 — Chi tiết điểm một lớp
 */
export default function ClassGradeDetailScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LearningView report />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cls = MOCK_CLASS_GRADES.find((c) => c.id === id) ?? MOCK_CLASS_GRADES[0];

  return (
    <ScreenContainer className="bg-background">
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <Text className="text-[16px] font-bold text-ink-primary">Chi tiết điểm lớp</Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <View className="gap-1">
          <Text className="text-[24px] font-bold text-ink-primary">{cls.className}</Text>
          <Text className="text-[13px] text-ink-secondary">{cls.lecturerName}</Text>
        </View>

        <View className="flex-row items-center justify-between rounded-[20px] bg-primary-soft p-5">
          <View className="gap-1">
            <Text className="text-[11px] font-bold text-ink-secondary">ĐIỂM TỔNG KẾT TẠM TÍNH</Text>
            <Text className="text-[36px] font-bold text-primary">
              {cls.average.toFixed(1).replace('.', ',')}
            </Text>
          </View>
          <Badge label={`Xếp loại ${cls.rank}`} tone="success" />
        </View>

        <Text className="text-[17px] font-bold text-ink-primary">
          Thành phần điểm ({cls.components.length})
        </Text>

        <View className="gap-3">
          {cls.components.map((comp) => (
            <View key={comp.id} className="gap-2 rounded-[18px] bg-surface p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text className="text-[15px] font-bold text-ink-primary">{comp.title}</Text>
                  <Text className="text-[12px] text-ink-secondary">
                    Trọng số {comp.weight} · {comp.date}
                  </Text>
                </View>
                <Text className="text-[18px] font-bold text-primary">
                  {comp.score.toFixed(1).replace('.', ',')}
                </Text>
              </View>
              {comp.note ? (
                <Text className="rounded-[10px] bg-background p-2.5 text-[12px] text-ink-secondary">
                  Nhận xét GV: {comp.note}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
