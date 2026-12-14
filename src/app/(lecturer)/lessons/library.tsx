import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Check,
  Download,
  FileText,
  Film,
  Presentation,
  Search,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, BottomSheet, Button, EmptyState } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import {
  INITIAL_LIBRARY_DOCUMENTS,
  type LibraryDocumentItem,
} from '@/features/lecturer/mockData';
import { useToastStore } from '@/store';
import { cn } from '@/utils';

const FOLDERS = [
  'Tất cả',
  'Slide bài giảng',
  'Video minh họa',
  'Biểu mẫu & Rubric',
  'Tài liệu tham khảo',
];

/**
 * F068 (Thư viện tài liệu: chọn nhiều tệp / rỗng) & F068-D (Chi tiết tài liệu BottomSheet)
 */
export default function DocumentLibraryScreen() {
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const [documents, setDocuments] = useState<LibraryDocumentItem[]>(
    INITIAL_LIBRARY_DOCUMENTS
  );
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('Tất cả');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeDetailDoc, setActiveDetailDoc] = useState<LibraryDocumentItem | null>(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const folderMatch = selectedFolder === 'Tất cả' || doc.folder === selectedFolder;
      const queryMatch =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.folder.toLowerCase().includes(q);
      return folderMatch && queryMatch;
    });
  }, [documents, search, selectedFolder]);

  const toggleSelect = (docId: string) => {
    setSelectedIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setDocuments((prev) => prev.filter((d) => !selectedIds.includes(d.id)));
    showToast(`Đã xóa ${selectedIds.length} tài liệu khỏi thư viện`, 'info');
    setSelectedIds([]);
    setMultiSelectMode(false);
  };

  const handleBulkAttach = () => {
    if (selectedIds.length === 0) return;
    showToast(`Đã chọn ${selectedIds.length} tài liệu để đính kèm`, 'success');
    setSelectedIds([]);
    setMultiSelectMode(false);
    router.back();
  };

  const renderDocIcon = (type: LibraryDocumentItem['type']) => {
    if (type === 'video') return <Film size={20} color={NetHocColors.primary} />;
    if (type === 'slides') return <Presentation size={20} color={NetHocColors.primary} />;
    return <FileText size={20} color={NetHocColors.primary} />;
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Header */}
      <View className="h-12 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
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
          <Text className="text-[16px] font-bold text-ink-primary">Thư viện tài liệu</Text>
        </View>

        <Pressable
          onPress={() => {
            setMultiSelectMode((prev) => !prev);
            setSelectedIds([]);
          }}
          className="rounded-full bg-primary-soft px-3 py-1.5">
          <Text className="text-[12px] font-bold text-primary">
            {multiSelectMode ? 'Hủy chọn' : 'Chọn nhiều'}
          </Text>
        </Pressable>
      </View>

      {/* Search + Folder Filter Chips */}
      <View className="gap-3 px-5 pb-3 pt-2">
        <View className="h-11 flex-row items-center gap-2.5 rounded-[14px] bg-surface px-3.5">
          <Search size={18} color={NetHocColors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Tìm tên tài liệu, slide, video…"
            placeholderTextColor={NetHocColors.textSecondary}
            className="flex-1 text-[14px] text-ink-primary"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}>
          {FOLDERS.map((folder) => {
            const active = selectedFolder === folder;
            return (
              <Pressable
                key={folder}
                onPress={() => setSelectedFolder(folder)}
                className={cn(
                  'rounded-full px-3.5 py-2',
                  active ? 'bg-primary' : 'bg-surface'
                )}>
                <Text
                  className={cn(
                    'text-[12px] font-semibold',
                    active ? 'text-white' : 'text-ink-secondary'
                  )}>
                  {folder}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Document List */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
        showsVerticalScrollIndicator={false}>
        {filteredDocs.length === 0 ? (
          <EmptyState
            title="Thư viện tài liệu trống"
            description="Không có tệp nào phù hợp. Bạn có thể tải tài liệu mới hoặc đặt lại bộ lọc."
            actionLabel="Khôi phục tài liệu mẫu"
            onAction={() => {
              setDocuments(INITIAL_LIBRARY_DOCUMENTS);
              setSearch('');
              setSelectedFolder('Tất cả');
            }}
          />
        ) : (
          filteredDocs.map((doc) => {
            const selected = selectedIds.includes(doc.id);
            return (
              <Pressable
                key={doc.id}
                onPress={() => {
                  if (multiSelectMode) {
                    toggleSelect(doc.id);
                  } else {
                    setActiveDetailDoc(doc);
                  }
                }}
                onLongPress={() => {
                  if (!multiSelectMode) {
                    setMultiSelectMode(true);
                    setSelectedIds([doc.id]);
                  }
                }}
                className={cn(
                  'flex-row items-center gap-3.5 rounded-[18px] border bg-surface p-4',
                  selected ? 'border-primary bg-primary-soft/40' : 'border-transparent'
                )}>
                {multiSelectMode ? (
                  <View
                    className={cn(
                      'h-5 w-5 items-center justify-center rounded-[6px] border',
                      selected ? 'border-primary bg-primary' : 'border-slate-300 bg-surface'
                    )}>
                    {selected ? <Check size={13} color="#ffffff" /> : null}
                  </View>
                ) : null}

                <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                  {renderDocIcon(doc.type)}
                </View>

                <View className="flex-1 gap-1">
                  <Text
                    className="text-[14px] font-bold text-ink-primary"
                    numberOfLines={1}>
                    {doc.name}
                  </Text>
                  <Text className="text-[12px] text-ink-secondary">
                    {doc.folder} · {doc.sizeLabel} · {doc.updatedAt}
                  </Text>
                </View>

                <Badge label={doc.pagesOrDuration} tone="neutral" />
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* Bulk Action Bar when in Multi-Select Mode */}
      {multiSelectMode ? (
        <View className="flex-row gap-2.5 border-t border-border bg-surface px-5 pb-4 pt-3">
          <Pressable
            onPress={handleBulkDelete}
            disabled={selectedIds.length === 0}
            className={cn(
              'flex-row items-center justify-center gap-1.5 rounded-[14px] bg-[#fee2e2] px-4 py-3',
              selectedIds.length === 0 ? 'opacity-40' : ''
            )}>
            <Trash2 size={16} color={NetHocColors.error} />
            <Text className="text-[13px] font-bold text-[#b91c1c]">
              Xóa ({selectedIds.length})
            </Text>
          </Pressable>

          <View className="flex-1">
            <Button
              label={`Dùng ${selectedIds.length} tệp đã chọn`}
              disabled={selectedIds.length === 0}
              onPress={handleBulkAttach}
            />
          </View>
        </View>
      ) : null}

      {/* F068-D: Document Detail BottomSheet */}
      <BottomSheet
        visible={!!activeDetailDoc}
        title="Chi tiết tài liệu"
        onClose={() => setActiveDetailDoc(null)}>
        {activeDetailDoc ? (
          <View className="gap-4 pb-4">
            <View className="flex-row items-center gap-3 rounded-[16px] bg-primary-soft p-3.5">
              <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-surface">
                {renderDocIcon(activeDetailDoc.type)}
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-bold text-ink-primary">
                  {activeDetailDoc.name}
                </Text>
                <Text className="text-[12px] text-ink-secondary">
                  {activeDetailDoc.sizeLabel} · {activeDetailDoc.pagesOrDuration} · Cập nhật{' '}
                  {activeDetailDoc.updatedAt}
                </Text>
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-bold text-ink-primary">Mô tả</Text>
              <Text className="text-[13px] leading-[20px] text-ink-secondary">
                {activeDetailDoc.description}
              </Text>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-bold text-ink-primary">Đang dùng trong lớp</Text>
              <View className="flex-row flex-wrap gap-2">
                {activeDetailDoc.usedInClasses.map((className) => (
                  <Badge key={className} label={className} tone="primary" />
                ))}
              </View>
            </View>

            <View className="gap-2.5 pt-1">
              <Button
                label="Tải về thiết bị"
                leftIcon={<Download size={16} color="#ffffff" />}
                onPress={() => {
                  showPreset('pdf');
                  setActiveDetailDoc(null);
                }}
              />
              <Button
                variant="outline"
                label="Tạo bài giảng từ tài liệu này"
                onPress={() => {
                  setActiveDetailDoc(null);
                  router.push(ROUTES.LECTURER_LESSONS.CREATE);
                }}
              />
            </View>
          </View>
        ) : null}
      </BottomSheet>
    </ScreenContainer>
  );
}
