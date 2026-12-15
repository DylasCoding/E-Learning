import { MOCK_CLASS_GRADES, type ReportData } from '@/features/grades';
import { useClass } from '@/features/classes/services';
import { useResource } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { Card, EmptyState, SkeletonCard , Badge } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';

/**
 * F046 — Chi tiết điểm một lớp
 */
export default function ClassGradeDetailScreen() {
  const demo = APP_CONFIG.useMockApi;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const course = useClass(demo ? '' : id ?? '');
  const report = useResource<ReportData>('/classes/' + id + '/report', !demo && !!id);
  const entry = report.data?.rows[0];
  const mockClass = MOCK_CLASS_GRADES.find((c) => c.id === id) ?? MOCK_CLASS_GRADES[0];
  const name = demo ? mockClass.className : report.data?.className ?? '';
  const lecturer = demo ? mockClass.lecturerName : course.data?.lecturer.fullName;
  const average = (demo ? mockClass.average : entry?.average) ?? null;
  const components = demo
    ? mockClass.components.map((c) => ({ ...c, meta: 'Trọng số ' + c.weight + ' · ' + c.date }))
    : (entry?.grades ?? []).map((c) => ({
      ...c,
      note: undefined,
      meta: c.score !== null ? 'Đã công bố' : c.submitted ? 'Chờ công bố' : 'Chưa nộp',
    }));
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
        {!demo && !id ? <Card><EmptyState title="Không tìm thấy lớp." /></Card>
          : !demo && report.error ? <Result query={report}>{() => null}</Result>
          : !demo && report.isLoading ? <SkeletonCard /> : <>
        <View className="gap-1">
          <Text className="text-[24px] font-bold text-ink-primary">{name}</Text>
          <Text className="text-[13px] text-ink-secondary">{lecturer}</Text>
        </View>

        <View className="flex-row items-center justify-between rounded-[20px] bg-primary-soft p-5">
          <View className="gap-1">
            <Text className="text-[11px] font-bold text-ink-secondary">ĐIỂM TỔNG KẾT TẠM TÍNH</Text>
            <Text className="text-[36px] font-bold text-primary">
              {average === null ? '—' : average.toFixed(1).replace('.', ',')}
            </Text>
          </View>
          {demo && <Badge label={`Xếp loại ${mockClass.rank}`} tone="success" />}
        </View>

        <Text className="text-[17px] font-bold text-ink-primary">
          Thành phần điểm ({components.length})
        </Text>

        <View className="gap-3">
          {components.map((comp) => (
            <View key={comp.id} className="gap-2 rounded-[18px] bg-surface p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text className="text-[15px] font-bold text-ink-primary">{comp.title}</Text>
                  <Text className="text-[12px] text-ink-secondary">
                    {comp.meta}
                  </Text>
                </View>
                <Text className="text-[18px] font-bold text-primary">
                  {comp.score === null ? '—' : comp.score.toFixed(1).replace('.', ',')}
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
        </>}
      </ScrollView>
    </ScreenContainer>
  );
}
