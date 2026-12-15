import { useMutation } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { MOCK_CLASS_MATERIALS } from '@/features/classes/data/classData';
import { ClassHeader, ClassSearch, EmptyClassCard } from '@/features/classes/components/StudentBoard';
import { useClass } from '@/features/classes/services';
import { go, Hint, Result } from '@/components/layout/Resource';
import { saveLessonFile } from '@/components/ui/Attachments';
import { ROUTES as R } from '@/constants/routes';
import { useResource } from '@/services/api/resources';
import { useState } from 'react';
import { APP_CONFIG } from '@/constants/config';
import { router, useLocalSearchParams } from 'expo-router';
import { Download, FileText, FolderOpen } from 'lucide-react-native';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, Card, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useDevScenarioStore, useToastStore } from '@/store';

/**
 * F021 — Tài liệu lớp (Thư mục và tệp · Rỗng)
 */
export default function ClassMaterialsScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <ClassLibrary />;
}
function DemoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const scenario = useDevScenarioStore((s) => s.scenario);
  const showPreset = useToastStore((s) => s.showPreset);

  const items =
    scenario === 'empty'
      ? []
      : MOCK_CLASS_MATERIALS.filter((m) => !id || m.classId === id || id === 'cls-ux01');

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

type Material = {
  id: string;
  mime: string;
  size: number;
  createdAt: string;
  lesson: { id: string; title: string; chapter: { title: string } };
};

const types = ['Tất cả', 'PDF', 'Slide', 'Ảnh'] as const;
const nameOf = (file: Material) => file.lesson.title + '.' + file.mime.split('/')[1];
const day = (file: Material) => new Date(file.createdAt).toLocaleDateString('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit',
});

function ClassLibrary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = useClass(id);
  const files = useResource<Material[]>('/classes/' + id + '/materials', !!id);
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('');
  const [type, setType] = useState<typeof types[number]>('Tất cả');
  const save = useMutation({
    mutationFn: (file: Material) => saveLessonFile(file, file.lesson.id, file.lesson.title),
    onSuccess: () => useToastStore.getState().showPreset('pdf',
      Platform.OS === 'web' ? 'Đã bắt đầu tải tài liệu' : undefined),
  });
  const filtered = (files.data ?? []).filter((file) => {
    const label = nameOf(file) + ' ' + file.lesson.chapter.title;
    if (!label.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))) return false;
    if (type === 'Ảnh') return file.mime.startsWith('image/');
    if (type === 'Slide') return file.mime === 'application/pdf' && /slide/i.test(file.lesson.title);
    return type === 'Tất cả' || file.mime === 'application/pdf';
  });
  const folders = [...new Set(filtered.map((file) => file.lesson.chapter.title))];
  const visible = folder ? filtered.filter((file) => file.lesson.chapter.title === folder) : filtered;
  const back = () => router.canGoBack() ? router.back() : go(R.STUDENT_CLASS.DETAIL, id, {}, true);
  return <ScreenContainer bottomSafeArea>
    <ClassHeader title="Tài liệu lớp" options={() => { setFolder(''); setSearch(''); setType('Tất cả'); void files.refetch(); }} />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 20 }}>
      <Result query={course}>{(c) => <>
        <ClassSearch title={files.data?.length ? 'Tài liệu cho mỗi bước học.' : 'Tài liệu lớp học'}
          name={c.name} value={search} change={(s) => { setFolder(''); setSearch(s); }} placeholder="Tìm tài liệu trong lớp" />
        <View className="flex-row">
          {types.map((category) => <Pressable key={category} accessibilityRole="tab" accessibilityState={{ selected: type === category }}
            className={type === category ? 'flex-1 items-center border-b-[3px] border-primary py-[12px]' : 'flex-1 items-center border-b border-border py-[12px]'}
            onPress={() => { setFolder(''); setType(category); }}>
            <Text className={type === category ? 'text-[12px] font-semibold text-primary' : 'text-[12px] text-ink-secondary'}>{category}</Text>
          </Pressable>)}
        </View>
        {files.data?.length === 0 && !files.error ? (
          <EmptyClassCard title="Chưa có tài liệu chia sẻ" body="Tài liệu sẽ xuất hiện khi giảng viên tải lên. Bạn có thể quay lại bảng tin để xem thông báo mới."
            action="Về bảng tin lớp" open={back} />
        ) : <Result query={files}>{() => visible.length === 0 ? <Hint>Không tìm thấy tài liệu.</Hint> : <>
          <Text className="text-[18px] font-semibold text-ink-primary">Thư mục · {folders.length}</Text>
          <View className="gap-[12px] rounded-[20px] bg-surface p-[16px]">
            {folders.map((title) => {
              const group = filtered.filter((file) => file.lesson.chapter.title === title);
              return <Pressable key={title} className="flex-row items-center gap-[12px]" onPress={() => setFolder(folder === title ? '' : title)}>
                <View className="h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-primary-soft">
                  <Image source={require('@/assets/figma/class-chapter.svg')} style={{ width: 24, height: 24 }} />
                </View>
                <View className="flex-1 gap-[4px]">
                  <Text className="text-[14px] font-semibold leading-[20px] text-ink-primary">{title}</Text>
                  <Text className="text-[12px] text-ink-secondary">{group.length} tài liệu · Cập nhật {day(group[0])}</Text>
                </View>
                <Text className="text-primary">{folder === title ? '⌄' : '›'}</Text>
              </Pressable>;
            })}
          </View>
          <Text className="text-[18px] font-semibold text-ink-primary">{folder || 'Tài liệu mới nhất'}</Text>
          <View className="gap-[12px] rounded-[20px] bg-surface p-[16px]">
            {visible.map((file, index) => {
              const pdf = file.mime === 'application/pdf';
              const open = () => go(pdf ? R.STUDENT_LESSONS.PDF : R.STUDENT_LESSONS.READING, file.lesson.id, { fileId: file.id });
              return <View key={file.id} className="gap-[12px]">
                <View className="flex-row items-center gap-[12px]">
                  <Pressable onPress={open} className="flex-1 flex-row items-center gap-[12px]">
                    <View className="h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-primary-soft">
                      <Image source={require('@/assets/figma/class-paperclip.svg')} style={{ width: 24, height: 24 }} />
                    </View>
                    <View className="flex-1 gap-[4px]">
                      <Text className="text-[14px] font-semibold leading-[20px] text-ink-primary">{nameOf(file)}</Text>
                      <Text className="text-[12px] text-ink-secondary">{pdf ? 'PDF' : 'Ảnh'} · {Math.ceil(file.size / 1024)} KB · {day(file)}</Text>
                    </View>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={'Tải ' + nameOf(file)} hitSlop={10}
                    disabled={save.isPending} onPress={() => save.mutate(file)}>
                    <Text className="text-primary">{save.isPending && save.variables.id === file.id ? '…' : '↓'}</Text>
                  </Pressable>
                </View>
                {index === 0 && <Pressable onPress={open}><Text className="text-[12px] text-primary">Xem tài liệu →</Text></Pressable>}
                {save.isError && save.variables.id === file.id && <Button label="Lỗi tải tài liệu · Thử lại" variant="soft" onPress={() => save.mutate(file)} />}
              </View>;
            })}
          </View>
        </>}</Result>}
      </>}</Result>
    </ScrollView>
  </ScreenContainer>;
}
