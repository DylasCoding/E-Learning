import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeftRight,
  CheckCircle2,
  CloudUpload,
  File,
  FileText,
  Folder,
  FolderOpen,
  Search,
  Video,
  XCircle,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useEditable, useLecturerLibrary } from '@/features/live/lecturer';
import {
  INITIAL_LIBRARY_DOCUMENTS,
  type LibraryDocumentItem,
  type LibraryFolderItem,
} from '@/features/lecturer/mockData';
import { useToastStore } from '@/store';

type FileFilter = 'all' | 'video' | 'doc';

/**
 * F068 (Thư viện tài liệu: Mặc định & Rỗng) + F068-D (Chi tiết tài liệu)
 */
export default function DocumentLibraryScreen() {
  const { classId } = useLocalSearchParams<{ classId?: string }>();
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const library = useLecturerLibrary();
  const [folders, setFolders] = useEditable<LibraryFolderItem[]>(library.data.folders);
  const [documents, setDocumentsFn] = useEditable<LibraryDocumentItem[]>(library.data.documents);
  const setDocuments = (next: LibraryDocumentItem[]) => setDocumentsFn(() => next);
  const [selectedInit] = useState(() => !APP_CONFIG.useMockApi);
  const [search, setSearch] = useState('');
  const [fileFilter, setFileFilter] = useState<FileFilter>('all');
  const [activeFolderName, setActiveFolderName] = useState<string | null>(null);
  const [sortNewest, setSortNewest] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>(selectedInit ? [] : ['doc-1']);
  const [detailDoc, setDetailDoc] = useState<LibraryDocumentItem | null>(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const totalMbLabel = useMemo(() => {
    const sum = documents.reduce((acc, d) => acc + d.sizeMb, 0);
    return sum.toFixed(1).replace('.', ',');
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = documents.filter((doc) => {
      const folderOk = !activeFolderName || doc.folder === activeFolderName;
      const typeOk =
        fileFilter === 'all'
          ? true
          : fileFilter === 'video'
            ? doc.type === 'video'
            : doc.type !== 'video';
      const queryOk =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.folder.toLowerCase().includes(q);
      return folderOk && typeOk && queryOk;
    });
    return sortNewest ? list : [...list].sort((a, b) => b.sizeMb - a.sizeMb);
  }, [documents, activeFolderName, fileFilter, search, sortNewest]);

  const isEmptyLibrary = documents.length === 0;

  const toggleSelect = (docId: string) => {
    setSelectedIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleCreateFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      showPreset('required', 'Vui lòng nhập tên thư mục');
      return;
    }
    setFolders((prev) => [...prev, { id: `fld-${Date.now()}`, name: trimmed }]);
    setNewFolderName('');
    setCreateFolderOpen(false);
    showToast(`Đã tạo thư mục "${trimmed}"`, 'success');
  };

  const handleUseForOtherCourse = () => {
    const picked = documents.filter((d) => selectedIds.includes(d.id));
    if (picked.length === 0) {
      showPreset('required', 'Vui lòng chọn ít nhất 1 tệp');
      return;
    }
    showToast(`Đã gắn ${picked.length} tệp từ thư viện`, 'success');
    router.push({
      pathname: ROUTES.LECTURER_LESSONS.CREATE,
      params: {
        classId: classId || 'cls-ux01',
        attachedDoc: picked[0].name,
      },
    });
  };

  const renderDocIcon = (type: LibraryDocumentItem['type'], size = 22) => {
    if (type === 'video') {
      return <Video size={size} color={NetHocColors.primary} />;
    }
    if (type === 'pdf') {
      return <FileText size={size} color={NetHocColors.primary} />;
    }
    return <File size={size} color={NetHocColors.primary} />;
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      {/* Header */}
      <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
        <Pressable
          onPress={() => router.back()}
          className="h-[44px] w-[44px] items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 24, height: 24 }}
            contentFit="contain"
          />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">Thư viện tài liệu</Text>
        <Pressable
          onPress={() => setHeaderMenuOpen(true)}
          className="h-[44px] w-[44px] items-end justify-center">
          <Image
            source={require('@/assets/figma/icon-more-vertical.svg')}
            style={{ width: 20, height: 20 }}
            contentFit="contain"
          />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        {/* Title Row + Upload Icon */}
        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <Text className="text-[24px] font-bold tracking-[-0.5px] text-[#0f172a]">
              Tài liệu của tôi
            </Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: ROUTES.LECTURER_LESSONS.UPLOAD,
                  params: { classId: classId || 'cls-ux01' },
                })
              }
              hitSlop={8}
              className="h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dbeafe]">
              <CloudUpload size={20} color={NetHocColors.primary} />
            </Pressable>
          </View>
          <Text className="text-[13px] text-[#475569]">
            {isEmptyLibrary
              ? 'Lưu một lần, dùng cho nhiều học phần.'
              : `${documents.length} tệp · ${folders.length} thư mục · Đã dùng ${totalMbLabel} MB`}
          </Text>
        </View>

        {/* Search Input */}
        <View className="h-[48px] flex-row items-center gap-2.5 rounded-[12px] border border-[#e2e8f0] bg-white px-3.5">
          <Search size={18} color="#64748b" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Tìm tên tệp, thư mục…"
            placeholderTextColor="#94a3b8"
            className="flex-1 text-[14px] text-[#0f172a]"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <XCircle size={18} color="#94a3b8" />
            </Pressable>
          ) : null}
        </View>

        {/* 3 Filter Chips */}
        <View className="flex-row gap-2">
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'video', label: 'Video' },
              { key: 'doc', label: 'Tài liệu' },
            ] as const
          ).map((chip) => {
            const active = fileFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setFileFilter(chip.key)}
                className={`h-[36px] items-center justify-center rounded-full px-4 ${
                  active ? 'bg-[#2563eb]' : 'border border-[#e2e8f0] bg-white'
                }`}>
                <Text
                  className={`text-[13px] font-semibold ${
                    active ? 'text-white' : 'text-[#475569]'
                  }`}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isEmptyLibrary ? (
          /* F068 Empty State matching Figma */
          <View className="mt-4 items-center gap-3 rounded-[16px] bg-white p-6">
            <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-[#dbeafe]">
              <FolderOpen size={22} color={NetHocColors.primary} />
            </View>
            <Text className="text-center text-[18px] font-bold text-[#0f172a]">
              Thư viện đang chờ tài liệu
            </Text>
            <Text className="text-center text-[14px] leading-[20px] text-[#475569]">
              Tải lên video, slide PDF hoặc bài tập một lần để dùng lại nhanh cho nhiều học phần.
            </Text>
            <Pressable
              onPress={() => setCreateFolderOpen(true)}
              className="mt-1 h-[44px] items-center justify-center rounded-full border border-[#2563eb] bg-white px-5">
              <Text className="text-[14px] font-semibold text-[#2563eb]">+ Tạo thư mục</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Folders 2-col Grid */}
            <View className="gap-2.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-[14px] font-bold text-[#0f172a]">Thư mục</Text>
                <Pressable onPress={() => setCreateFolderOpen(true)} hitSlop={8}>
                  <Text className="text-[13px] font-semibold text-[#2563eb]">+ Tạo mới</Text>
                </Pressable>
              </View>

              <View className="flex-row flex-wrap gap-2.5">
                {folders.map((folder) => {
                  const count = documents.filter((d) => d.folder === folder.name).length;
                  const active = activeFolderName === folder.name;
                  return (
                    <Pressable
                      key={folder.id}
                      onPress={() => setActiveFolderName(active ? null : folder.name)}
                      className={`min-w-[47%] flex-1 gap-1.5 rounded-[16px] border p-3 ${
                        active
                          ? 'border-[#2563eb] bg-[#dbeafe]'
                          : 'border-transparent bg-[#dbeafe]'
                      }`}>
                      <Folder size={22} color={NetHocColors.primary} />
                      <Text
                        className="text-[14px] font-semibold text-[#0f172a]"
                        numberOfLines={1}>
                        {folder.name}
                      </Text>
                      <Text className="text-[12px] text-[#475569]">{count} tệp</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Files List Header */}
            <View className="flex-row items-center justify-between pt-1">
              <Text className="text-[14px] font-bold text-[#0f172a]">
                {activeFolderName
                  ? `${activeFolderName} · ${filteredDocs.length}`
                  : `Tất cả tệp · ${filteredDocs.length}`}
              </Text>
              <Pressable onPress={() => setSortNewest((v) => !v)} hitSlop={8}>
                <Text className="text-[12px] font-semibold text-[#2563eb]">
                  {sortNewest ? 'Mới nhất ↓' : 'Dung lượng ↓'}
                </Text>
              </Pressable>
            </View>

            {/* Document Cards */}
            <View className="gap-2.5">
              {filteredDocs.map((doc) => {
                const selected = selectedIds.includes(doc.id);
                return (
                  <Pressable
                    key={doc.id}
                    onPress={() => toggleSelect(doc.id)}
                    className={`flex-row items-center gap-3 rounded-[16px] border p-3 ${
                      selected
                        ? 'border-[#2563eb] bg-[#dbeafe]'
                        : 'border-[#e2e8f0] bg-white'
                    }`}>
                    <View
                      className={`h-[42px] w-[42px] items-center justify-center rounded-[12px] ${
                        selected ? 'bg-white' : 'bg-[#dbeafe]'
                      }`}>
                      {renderDocIcon(doc.type)}
                    </View>

                    <View className="flex-1 gap-0.5">
                      <Pressable onPress={() => setDetailDoc(doc)}>
                        <Text
                          className="text-[14px] font-semibold text-[#0f172a]"
                          numberOfLines={1}>
                          {doc.name}
                        </Text>
                      </Pressable>
                      <Text className="text-[12px] text-[#475569]" numberOfLines={1}>
                        {doc.subtitle}
                      </Text>
                    </View>

                    {selected ? (
                      <Pressable onPress={() => setDetailDoc(doc)} hitSlop={8}>
                        <CheckCircle2 size={22} color={NetHocColors.primary} />
                      </Pressable>
                    ) : (
                      <Pressable
                        onPress={() => setDetailDoc(doc)}
                        hitSlop={8}
                        className="h-8 w-8 items-center justify-center">
                        <Image
                          source={require('@/assets/figma/icon-more-vertical.svg')}
                          style={{ width: 18, height: 18 }}
                          contentFit="contain"
                        />
                      </Pressable>
                    )}
                  </Pressable>
                );
              })}

              {filteredDocs.length === 0 ? (
                <Text className="py-6 text-center text-[13px] text-[#475569]">
                  Không tìm thấy tệp phù hợp với bộ lọc hiện tại.
                </Text>
              ) : null}
            </View>

            {selectedIds.length > 0 ? (
              <Text className="text-[12px] text-[#2563eb]">
                Đã chọn {selectedIds.length} tệp · Dùng lại mà không cần tải lên lần nữa.
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Fixed Bottom Primary Pill CTA */}
      <View className="bg-[#f8fafc] px-5 pb-5 pt-3">
        {isEmptyLibrary ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: ROUTES.LECTURER_LESSONS.UPLOAD,
                params: { classId: classId || 'cls-ux01' },
              })
            }
            className="h-[52px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">+ Tải tài liệu đầu tiên</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleUseForOtherCourse}
            className={`h-[52px] items-center justify-center rounded-full ${
              selectedIds.length > 0 ? 'bg-[#2563eb]' : 'bg-[#afafaf]'
            }`}>
            <Text
              className={`text-[14px] font-semibold ${
                selectedIds.length > 0 ? 'text-white' : 'text-[#484848]'
              }`}>
              Dùng cho học phần khác · {selectedIds.length} tệp
            </Text>
          </Pressable>
        )}
      </View>

      {/* Header More Options BottomSheet */}
      <BottomSheet
        visible={headerMenuOpen}
        title="Tùy chọn thư viện"
        onClose={() => setHeaderMenuOpen(false)}>
        <View className="gap-2 pb-2">
          <Pressable
            onPress={() => {
              setHeaderMenuOpen(false);
              setCreateFolderOpen(true);
            }}
            className="flex-row items-center gap-3 rounded-[12px] bg-[#f8fafc] p-3.5">
            <Folder size={20} color={NetHocColors.primary} />
            <Text className="text-[14px] font-semibold text-[#0f172a]">Tạo thư mục mới</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setHeaderMenuOpen(false);
              if (isEmptyLibrary) {
                setDocuments(INITIAL_LIBRARY_DOCUMENTS);
                setSelectedIds(['doc-1']);
                showToast('Đã khôi phục tài liệu mẫu', 'info');
              } else {
                setDocuments([]);
                setSelectedIds([]);
                showToast('Đang xem trạng thái thư viện rỗng (F068)', 'info');
              }
            }}
            className="flex-row items-center gap-3 rounded-[12px] bg-[#f8fafc] p-3.5">
            <ArrowLeftRight size={20} color={NetHocColors.primary} />
            <Text className="text-[14px] font-semibold text-[#0f172a]">
              {isEmptyLibrary ? 'Khôi phục danh sách tệp mẫu' : 'Xem trạng thái thư viện rỗng'}
            </Text>
          </Pressable>
        </View>
      </BottomSheet>

      {/* Create Folder BottomSheet */}
      <BottomSheet
        visible={createFolderOpen}
        title="Tạo thư mục mới"
        onClose={() => setCreateFolderOpen(false)}>
        <View className="gap-3 pb-2">
          <View className="h-[48px] justify-center rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3.5">
            <TextInput
              value={newFolderName}
              onChangeText={setNewFolderName}
              placeholder="Ví dụ: Đại số tuyến tính"
              placeholderTextColor="#94a3b8"
              className="text-[14px] text-[#0f172a]"
            />
          </View>
          <Pressable
            onPress={handleCreateFolder}
            className="h-[48px] items-center justify-center rounded-full bg-[#2563eb]">
            <Text className="text-[14px] font-semibold text-white">Tạo thư mục</Text>
          </Pressable>
        </View>
      </BottomSheet>

      {/* F068-D: Chi tiết tài liệu Full-screen Modal matching Figma */}
      <Modal
        visible={detailDoc !== null}
        animationType="slide"
        onRequestClose={() => setDetailDoc(null)}>
        <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
          {/* Header */}
          <View className="h-[56px] flex-row items-center gap-3 bg-[#f8fafc] px-5">
            <Pressable
              onPress={() => setDetailDoc(null)}
              className="h-[44px] w-[44px] items-start justify-center">
              <Image
                source={require('@/assets/figma/icon-back.svg')}
                style={{ width: 24, height: 24 }}
                contentFit="contain"
              />
            </Pressable>
            <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
              Chi tiết tài liệu
            </Text>
          </View>

          {detailDoc ? (
            <>
              <ScrollView
                className="flex-1"
                contentContainerStyle={{
                  paddingHorizontal: 20,
                  paddingTop: 16,
                  paddingBottom: 140,
                  gap: 20,
                }}
                showsVerticalScrollIndicator={false}>
                {/* 72x72 Icon Box + Title + Subtitle */}
                <View className="items-center gap-3">
                  <View className="h-[72px] w-[72px] items-center justify-center rounded-[20px] bg-[#dbeafe]">
                    {renderDocIcon(detailDoc.type, 34)}
                  </View>
                  <View className="items-center gap-1 px-2">
                    <Text className="text-center text-[24px] font-bold leading-[30px] tracking-[-0.5px] text-[#0f172a]">
                      {detailDoc.name}
                    </Text>
                    <Text className="text-center text-[13px] text-[#475569]">
                      {detailDoc.formatLabel} · {detailDoc.sizeLabel} · {detailDoc.pagesOrDuration}
                    </Text>
                  </View>
                </View>

                {/* Thông tin tệp Card */}
                <View className="gap-3 rounded-[20px] bg-white p-4">
                  <Text className="text-[15px] font-bold text-[#0f172a]">Thông tin tệp</Text>

                  <View className="gap-2.5">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[13px] text-[#475569]">Thư mục</Text>
                      <Text className="text-[13px] font-semibold text-[#0f172a]">
                        {detailDoc.folder}
                      </Text>
                    </View>
                    <View className="h-[1px] bg-[#f1f5f9]" />
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[13px] text-[#475569]">Định dạng</Text>
                      <Text className="text-[13px] font-semibold text-[#0f172a]">
                        {detailDoc.formatLabel}
                      </Text>
                    </View>
                    <View className="h-[1px] bg-[#f1f5f9]" />
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[13px] text-[#475569]">
                        {detailDoc.type === 'video' ? 'Thời lượng' : 'Số trang'}
                      </Text>
                      <Text className="text-[13px] font-semibold text-[#0f172a]">
                        {detailDoc.pagesOrDuration}
                      </Text>
                    </View>
                    <View className="h-[1px] bg-[#f1f5f9]" />
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[13px] text-[#475569]">Cập nhật</Text>
                      <Text className="text-[13px] font-semibold text-[#0f172a]">
                        {detailDoc.updatedAt}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Quyền truy cập Banner (#dbeafe) */}
                <View className="gap-1.5 rounded-[12px] bg-[#dbeafe] p-3.5">
                  <Text className="text-[13px] font-bold text-[#2563eb]">Quyền truy cập</Text>
                  <Text className="text-[13px] leading-[19px] text-[#0f172a]">
                    Chỉ giảng viên nhìn thấy tệp này cho đến khi được đính kèm vào một bài giảng đã
                    đăng.
                  </Text>
                </View>
              </ScrollView>

              {/* Fixed Bottom 2 Buttons matching Figma F068-D */}
              <View className="gap-2.5 bg-[#f8fafc] px-5 pb-5 pt-3">
                <Pressable
                  onPress={() => {
                    const target = detailDoc;
                    setDetailDoc(null);
                    router.push({
                      pathname: ROUTES.LECTURER_LESSONS.PREVIEW,
                      params: {
                        title: target.name.replace(/\.[^.]+$/, ''),
                        courseName: target.usedInClasses[0] ?? 'Thiết kế giao diện UX01',
                      },
                    });
                  }}
                  className="h-[52px] items-center justify-center rounded-[12px] bg-[#2563eb]">
                  <Text className="text-[14px] font-semibold text-white">Xem trước tài liệu</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    showPreset('pdf', `Đã tải ${detailDoc.name} (${detailDoc.sizeLabel})`);
                    setDetailDoc(null);
                  }}
                  className="h-[52px] items-center justify-center rounded-[12px] border border-[#2563eb] bg-white">
                  <Text className="text-[14px] font-semibold text-[#2563eb]">
                    Tải về · {detailDoc.sizeLabel}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
