import { useLocalSearchParams } from 'expo-router';
import { Download, FileText, FolderOpen } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Card, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { APP_CONFIG } from '@/constants/config';
import { useClassMaterials } from '@/features/live/student';
import { useDevScenarioStore, useToastStore } from '@/store';

/**
 * F021 — Tài liệu lớp (Thư mục và tệp · Rỗng)
 */
export default function ClassMaterialsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const scenario = useDevScenarioStore((s) => s.scenario);
  const showPreset = useToastStore((s) => s.showPreset);

  const { data: MOCK_CLASS_MATERIALS } = useClassMaterials(id);
  const items =
    scenario === 'empty'
      ? []
      : APP_CONFIG.useMockApi
        ? MOCK_CLASS_MATERIALS.filter((m) => !id || m.classId === id || id === 'cls-ux01')
        : MOCK_CLASS_MATERIALS;

  const folders = Array.from(new Set(items.map((i) => i.folder)));

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Tài liệu lớp học" subtitle={`${items.length} tệp tin`} />

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 32, gap: 18 }}>
        {items.length === 0 ? (
          <Card>
            <EmptyState
              icon={<FolderOpen size={28} color={NetHocColors.primary} />}
              title="Chưa có tài liệu nào"
              description="Giảng viên chưa đăng tải tài liệu học tập cho lớp này."
            />
          </Card>
        ) : (
          folders.map((folder) => (
            <View key={folder} className="gap-2.5">
              <View className="flex-row items-center gap-2">
                <FolderOpen size={16} color={NetHocColors.primary} />
                <Text className="text-[14px] font-bold text-ink-primary">{folder}</Text>
              </View>

              {items
                .filter((i) => i.folder === folder)
                .map((file) => (
                  <Card key={file.id} className="flex-row items-center gap-3 p-3.5">
                    <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                      <FileText size={20} color={NetHocColors.primary} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[14px] font-semibold text-ink-primary">
                        {file.name}
                      </Text>
                      <Text className="text-[12px] text-ink-secondary">
                        {file.type.toUpperCase()} · {file.sizeLabel} · {file.updatedAt}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => showPreset('pdf')}
                      hitSlop={8}
                      className="h-9 w-9 items-center justify-center rounded-[10px] bg-background active:bg-slate-200">
                      <Download size={18} color={NetHocColors.primary} />
                    </Pressable>
                  </Card>
                ))}
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
