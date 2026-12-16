import { MOCK_CLASS_GRADES, type ReportData } from '@/features/grades';
import { useClass } from '@/features/classes/services';
import { useResource } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { Card, EmptyState, SkeletonCard, Badge } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { ClassHeader } from '@/features/classes/components/StudentBoard';
import { dateLabel } from '@/features/grades/StudentSessions';
import { ROUTES } from '@/constants/routes';
import Svg, { Line, Polyline, Circle, Text as SvgText } from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';

/**
 * F046 — Chi tiết điểm một lớp
 */
export default function ClassGradeDetailScreen() {
  const demo = APP_CONFIG.useMockApi;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const course = useClass(demo ? '' : (id ?? ''));
  const report = useResource<ReportData>('/classes/' + id + '/report', !demo && !!id);
  const entry = report.data?.rows[0];
  const mockClass = MOCK_CLASS_GRADES.find((c) => c.id === id) ?? MOCK_CLASS_GRADES[0];
  const name = demo ? mockClass.className : (report.data?.className ?? '');
  const lecturer = demo ? mockClass.lecturerName : course.data?.lecturer.fullName;
  const average = (demo ? mockClass.average : entry?.average) ?? null;
  const components = demo
    ? mockClass.components.map((c) => ({
        id: c.id,
        title: c.title,
        score: c.score,
        meta: 'Trọng số ' + c.weight + ' · ' + c.date,
        kind: 'essay',
        attemptId: undefined,
        gradedAt: undefined,
      }))
    : (entry?.grades ?? []).map((c) => ({
        ...c,
        meta: c.gradedAt ? dateLabel(c.gradedAt) : c.submitted ? 'Chờ công bố' : 'Chưa nộp',
      }));
  const released = components
    .filter((c) => c.score !== null)
    .sort((a, b) => (a.gradedAt ?? '').localeCompare(b.gradedAt ?? ''));
  const chart = released
    .filter((c) => c.gradedAt)
    .map((c) => ({ value: c.score!, label: dateLabel(c.gradedAt!).slice(0, 5) }));
  const waiting = components.filter((c) => c.score === null);
  const open = (comp: (typeof components)[number]) => {
    if (comp.attemptId)
      router.push({
        pathname: ROUTES.STUDENT_ASSIGNMENTS.QUIZ_RESULT,
        params: { id: comp.attemptId },
      });
    else
      router.push({
        pathname:
          comp.kind === 'quiz'
            ? ROUTES.STUDENT_ASSIGNMENTS.QUIZ_INTRO
            : ROUTES.STUDENT_ASSIGNMENTS.ESSAY_DETAIL,
        params: { id: comp.id },
      });
  };
  return (
    <ScreenContainer bottomSafeArea>
      <ClassHeader
        title="Chi tiết điểm lớp"
        back={() =>
          router.canGoBack() ? router.back() : router.replace(ROUTES.STUDENT_GRADES.OVERVIEW)
        }
      />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 16,
          paddingHorizontal: 20,
          paddingBottom: 32,
          gap: 20,
        }}
      >
        {!demo && !id ? (
          <Card>
            <EmptyState title="Không tìm thấy lớp." />
          </Card>
        ) : !demo && report.error ? (
          <Result query={report}>{() => null}</Result>
        ) : !demo && course.error ? (
          <Result query={course}>{() => null}</Result>
        ) : !demo && (!report.data || !course.data) ? (
          <SkeletonCard />
        ) : (
          <>
            <Text className="text-[26px] leading-[31px] font-bold text-ink-primary">{name}</Text>
            <Text className="text-[13px] leading-[17px] text-ink-secondary">
              {course.data?.semester ? course.data.semester + ' · ' : ''}GV {lecturer}
            </Text>
            <View className="min-h-[113px] justify-between gap-3 rounded-[20px] bg-primary-soft p-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <Text className="text-[36px] font-semibold text-primary">
                    {average === null ? '—' : average.toFixed(1).replace('.', ',')}
                  </Text>
                  <Text className="text-[36px] font-semibold text-primary"> / 10</Text>
                </View>
                {demo && <Badge label={mockClass.rank} tone="primary" />}
              </View>
              <Text className="text-[12px] leading-[17px] text-ink-secondary">
                Điểm trung bình · {released.length} bài đã chấm
              </Text>
            </View>
            {!!chart.length && <Timeline values={chart} />}
            <Text className="text-[18px] leading-[26px] font-semibold text-ink-primary">
              Bài đã chấm · {released.length}
            </Text>
            {!components.length && <EmptyState title="Chưa có bài tập" />}
            {[...released, ...waiting].map((comp) => (
              <Pressable
                key={comp.id}
                accessibilityRole="button"
                onPress={() => open(comp)}
                className="min-h-[86px] justify-between gap-3 rounded-[20px] bg-surface p-4"
              >
                <View className="flex-row items-center gap-3">
                  <Text className="flex-1 text-[14px] font-semibold text-ink-primary">
                    {comp.title}
                  </Text>
                  {comp.score !== null && (
                    <Badge label={comp.score.toFixed(1).replace('.', ',')} tone="primary" />
                  )}
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-[12px] leading-[17px] text-ink-secondary">{comp.meta}</Text>
                  <Text className="text-[13px] font-semibold text-ink-primary">Xem bài ›</Text>
                </View>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function Timeline({ values }: { values: { value: number; label: string }[] }) {
  const width = Math.max(318, values.length * 60);
  const min = Math.min(6, Math.floor(Math.min(...values.map((p) => p.value)) / 2) * 2);
  const y = (score: number) => 120 - ((score - min) * 104) / (10 - min);
  const x = (index: number) =>
    values.length === 1 ? width / 2 : 52 + (index * (width - 84)) / (values.length - 1);
  const labels = [10, (10 + min) / 2, min];
  return (
    <View className="h-[222px] gap-3 rounded-[20px] bg-surface p-4">
      <Text className="text-[18px] leading-[26px] font-semibold text-ink-primary">
        Điểm theo thời gian
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Svg width={width} height={152} viewBox={'0 0 ' + width + ' 152'}>
          {labels.map((value) => (
            <Line
              key={value}
              x1={30}
              x2={width - 10}
              y1={y(value)}
              y2={y(value)}
              stroke="#dce4ee"
              strokeDasharray="3 3"
            />
          ))}
          {labels.map((value) => (
            <SvgText
              key={value}
              x={12}
              y={y(value) + 4}
              fontSize={11}
              fill="#475569"
              textAnchor="middle"
            >
              {value}
            </SvgText>
          ))}
          {values.length > 1 && (
            <Polyline
              fill="none"
              stroke="#2563eb"
              strokeWidth={3}
              points={values.map((p, i) => x(i) + ',' + y(p.value)).join(' ')}
            />
          )}
          {values.map((p, i) => (
            <Circle
              key={i}
              cx={x(i)}
              cy={y(p.value)}
              r={5}
              fill="#2563eb"
              stroke="white"
              strokeWidth={2}
            />
          ))}
          {values.map((p, i) => (
            <SvgText
              key={i}
              x={x(i)}
              y={y(p.value) - 8}
              fontSize={11}
              fill="#2563eb"
              textAnchor="middle"
            >
              {p.value.toFixed(1).replace('.', ',')}
            </SvgText>
          ))}
          {values.map((p, i) => (
            <SvgText key={i} x={x(i)} y={144} fontSize={11} fill="#475569" textAnchor="middle">
              {p.label}
            </SvgText>
          ))}
        </Svg>
      </ScrollView>
    </View>
  );
}
