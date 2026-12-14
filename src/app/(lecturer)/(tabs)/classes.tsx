import { Image } from 'expo-image';
import { router } from 'expo-router';
import { BookOpen, Plus, Search, SlidersHorizontal } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Card, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useDevScenarioStore } from '@/store';
import { cn } from '@/utils';

type ClassFilter = 'all' | 'active' | 'archived';

/**
 * F052 — Danh sách lớp giảng viên (Mặc định · Đã lưu trữ · Trống)
 * Khớp từng chi tiết Figma node 759:26566
 */
export default function LecturerClassesScreen() {
  const [filter, setFilter] = useState<ClassFilter>('all');
  const [query, setQuery] = useState('');

  const classes = useMockDbStore((s) => s.classes);
  const scenario = useDevScenarioStore((s) => s.scenario);

  const visible = useMemo(() => {
    if (scenario === 'empty') return [];
    const q = query.trim().toLowerCase();
    return classes.filter((c) => {
      const matchFilter =
        filter === 'all'
          ? c.status === 'active'
          : filter === 'active'
            ? c.status === 'active'
            : c.status === 'archived';
      const matchQuery =
        !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [classes, filter, query, scenario]);

  return (
    <ScreenContainer className="bg-background">
      <ScrollView
        className="flex-1 px-5 pt-3"
        contentContainerStyle={{ paddingBottom: 96, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Top brand + sky-blue Giảng viên badge matching Figma F052 */}
        <View className="flex-row items-center justify-between">
          <Text className="text-[13px] font-bold tracking-[0.5px] text-primary">NÉT HỌC</Text>
          <View className="rounded-full bg-[#7dd3fc] px-3.5 py-1">
            <Text className="text-[12px] font-bold text-ink-primary">Giảng viên</Text>
          </View>
        </View>

        <View className="gap-1">
          <Text className="text-[28px] font-bold tracking-[-0.6px] text-ink-primary">
            Lớp đang dạy
          </Text>
          <Text className="text-[14px] text-ink-secondary">
            Đồng hành cùng sinh viên, mỗi ngày.
          </Text>
        </View>

        {/* Search + soft-blue filter icon */}
        <View className="flex-row items-center gap-2.5">
          <View className="h-[46px] flex-1 flex-row items-center gap-2.5 rounded-[12px] border border-border bg-surface px-3.5">
            <Search size={18} color={NetHocColors.primary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Tìm lớp hoặc học phần"
              placeholderTextColor={NetHocColors.textMuted}
              className="flex-1 text-[14px] text-ink-primary"
            />
          </View>
          <Pressable
            onPress={() => setFilter((f) => (f === 'archived' ? 'all' : 'archived'))}
            className="h-[46px] w-[46px] items-center justify-center rounded-[12px] bg-primary-soft">
            <SlidersHorizontal size={18} color={NetHocColors.primary} />
          </Pressable>
        </View>

        {/* Filter pills */}
        <View className="flex-row gap-2.5">
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'active', label: 'Học phần' },
              { key: 'archived', label: 'Đã lưu trữ' },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              className={cn(
                'rounded-full px-5 py-2',
                filter === item.key ? 'bg-primary' : 'border border-border bg-surface'
              )}>
              <Text
                className={cn(
                  'text-[13px] font-semibold',
                  filter === item.key ? 'text-white' : 'text-ink-secondary'
                )}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {visible.length === 0 ? (
          <Card bordered={false}>
            <EmptyState
              icon={<BookOpen size={28} color={NetHocColors.primary} />}
              title={filter === 'archived' ? 'Chưa có lớp đã lưu trữ' : 'Chưa có lớp học nào'}
              description="Tạo lớp mới để bắt đầu chia sẻ tài liệu, điểm danh và giao bài cho sinh viên."
              actionLabel="+ Tạo lớp học"
              onAction={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
            />
          </Card>
        ) : (
          <View className="gap-4">
            {visible.map((cls) => (
              <View key={cls.id} className="gap-2">
                {/* Split horizontal white card matching Figma F052 */}
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.LECTURER_CLASS.DETAIL,
                      params: { id: cls.id },
                    })
                  }
                  className="flex-row items-center gap-3 rounded-[20px] bg-surface p-4 active:opacity-90">
                  <View className="flex-1 justify-between gap-4">
                    <Text className="text-[17px] font-bold leading-[23px] text-ink-primary">
                      {cls.name}
                    </Text>
                    <View className="self-start rounded-[12px] bg-primary px-5 py-2.5">
                      <Text className="text-[13px] font-semibold text-white">Vào lớp →</Text>
                    </View>
                  </View>

                  <Image
                    source={require('@/assets/figma/lesson-thumb.png')}
                    style={{ width: 136, height: 118, borderRadius: 14 }}
                    contentFit="cover"
                  />
                </Pressable>

                <Text className="px-1 text-[12px] text-ink-secondary">
                  {cls.studentCount} sinh viên · Mã {cls.code} · 5 bài chờ chấm
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Pressable
        onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
        className="absolute bottom-5 right-5 h-14 w-14 items-center justify-center rounded-full bg-primary active:bg-primary-dark"
        style={{
          shadowColor: '#2563eb',
          shadowOpacity: 0.35,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}>
        <Plus size={26} color={NetHocColors.white} />
      </Pressable>
    </ScreenContainer>
  );
}
