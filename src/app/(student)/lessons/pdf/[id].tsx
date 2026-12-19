import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { ChevronLeft, ChevronRight, Download, FileText } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, Card, ErrorState } from '@/components/ui';
import { DocumentViewer, type DocumentViewerHandle } from '@/components/documents/DocumentViewer';
import { APP_CONFIG } from '@/constants/config';
import { NetHocColors } from '@/constants/theme';
import { rowsOf } from '@/features/live/format';
import { api, HttpClientError } from '@/services/api';
import { downloadFile, listFiles, type DownloadedFile } from '@/services/files';
import { useToastStore } from '@/store';

interface Target {
  id: string;
  mime: string;
  title: string;
}

interface ApiMaterial {
  id: string;
  mime: string;
  lesson?: { title: string } | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VIEWABLE = ['application/pdf', 'image/jpeg', 'image/png'];

/** Picks the document to show: the file passed in, the lesson's own file, or the first class document. */
async function resolveTarget(lessonId?: string, fileId?: string, mime?: string, title?: string): Promise<Target | null> {
  if (fileId) return { id: fileId, mime: mime ?? 'application/pdf', title: title ?? 'Tài liệu' };
  if (lessonId && UUID.test(lessonId)) {
    const files = await listFiles('lesson', lessonId);
    const file = files.find((f) => f.mime && VIEWABLE.includes(f.mime));
    if (file) return { id: file.id, mime: file.mime!, title: title ?? file.filename ?? 'Tài liệu bài học' };
  }
  // Screens built from the Figma mock pass ids like "les-4"; show a real class document instead.
  const classes = rowsOf(await api.get<{ id: string }[] | { rows: { id: string }[] }>('/classes'));
  for (const cls of classes) {
    const materials = rowsOf(await api.get<ApiMaterial[]>(`/classes/${cls.id}/materials`));
    const pdf = materials.find((m) => m.mime === 'application/pdf');
    if (pdf) return { id: pdf.id, mime: pdf.mime, title: pdf.lesson?.title ?? 'Tài liệu lớp học' };
  }
  return null;
}

/**
 * F027 (Xem PDF / slide) & F027-E (Lỗi tải PDF). Downloads the document from the API and
 * shows it page by page.
 */
export default function PdfLessonScreen() {
  const params = useLocalSearchParams<{ id?: string; fileId?: string; mime?: string; title?: string }>();
  const showToast = useToastStore((s) => s.show);
  const viewer = useRef<DocumentViewerHandle>(null);

  const [target, setTarget] = useState<Target | null>(null);
  const [file, setFile] = useState<DownloadedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (APP_CONFIG.useMockApi) throw new Error('Xem tài liệu cần kết nối backend (EXPO_PUBLIC_USE_MOCK_API=false).');
      const found = await resolveTarget(params.id, params.fileId, params.mime, params.title);
      if (!found) throw new Error('Lớp học của bạn chưa có tài liệu nào.');
      if (cancelled) return;
      setTarget(found);
      const downloaded = await downloadFile(found.id, found.mime);
      if (!cancelled) setFile(downloaded);
    })().catch((e: unknown) => {
      if (cancelled) return;
      setError(e instanceof HttpClientError || e instanceof Error ? e.message : 'Không tải được tài liệu.');
    });
    return () => {
      cancelled = true;
    };
  }, [params.id, params.fileId, params.mime, params.title, attempt]);

  const goTo = useCallback((next: number) => {
    setPage(next);
    viewer.current?.goToPage(next);
  }, []);

  const handleSave = async () => {
    if (!file || !target) return;
    if (Platform.OS === 'web') {
      const link = document.createElement('a');
      link.href = file.uri;
      link.download = `${target.title}.${file.mime === 'application/pdf' ? 'pdf' : 'jpg'}`;
      link.click();
      return;
    }
    if (!(await Sharing.isAvailableAsync())) {
      showToast('Thiết bị không hỗ trợ lưu tệp', 'error');
      return;
    }
    // Opens the system sheet: "Lưu vào Tệp", Google Drive, Zalo…
    await Sharing.shareAsync(file.uri, { mimeType: file.mime, dialogTitle: target.title, UTI: file.mime === 'application/pdf' ? 'com.adobe.pdf' : 'public.jpeg' });
  };

  const isPdf = file?.mime === 'application/pdf';
  const subtitle = error ? 'Lỗi tải tài liệu' : pages > 1 ? `Trang ${page} / ${pages}` : (target?.title ?? 'Đang tải…');

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Xem PDF / Slide" subtitle={subtitle} />

      <View className="flex-1 justify-between px-5 pb-5 pt-4">
        {error ? (
          <Card className="my-auto">
            <ErrorState
              title="Không thể tải tài liệu"
              description={error}
              onRetry={() => {
                setError(null);
                setFile(null);
                setPages(0);
                setAttempt((n) => n + 1);
              }}
            />
          </Card>
        ) : (
          <Card className="flex-1 gap-3 overflow-hidden bg-surface p-3">
            <View className="flex-row items-center justify-between px-1">
              <View className="flex-1 flex-row items-center gap-2">
                <FileText size={18} color={NetHocColors.primary} />
                <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold text-primary">
                  {target?.title ?? 'Đang tìm tài liệu…'}
                </Text>
              </View>
              {pages > 1 ? (
                <Text className="text-[12px] font-semibold text-ink-secondary">
                  {page} / {pages}
                </Text>
              ) : null}
            </View>

            <View className="flex-1 overflow-hidden rounded-[12px] border border-border">
              {file ? (
                <DocumentViewer
                  ref={viewer}
                  file={file}
                  onLoaded={setPages}
                  onPageChange={setPage}
                  onError={setError}
                />
              ) : (
                <View className="flex-1 items-center justify-center gap-3">
                  <ActivityIndicator color={NetHocColors.primary} />
                  <Text className="text-[13px] text-ink-secondary">Đang tải tài liệu…</Text>
                </View>
              )}
            </View>

            {isPdf && pages > 1 ? (
              <View className="flex-row items-center justify-between">
                <Pressable
                  disabled={page <= 1}
                  onPress={() => goTo(Math.max(1, page - 1))}
                  className="flex-row items-center gap-1 rounded-[10px] border border-border px-3 py-2"
                  style={{ opacity: page <= 1 ? 0.4 : 1 }}>
                  <ChevronLeft size={16} color={NetHocColors.textPrimary} />
                  <Text className="text-[13px] font-semibold text-ink-primary">Trang trước</Text>
                </Pressable>

                <Pressable
                  disabled={page >= pages}
                  onPress={() => goTo(Math.min(pages, page + 1))}
                  className="flex-row items-center gap-1 rounded-[10px] border border-border px-3 py-2"
                  style={{ opacity: page >= pages ? 0.4 : 1 }}>
                  <Text className="text-[13px] font-semibold text-ink-primary">Trang sau</Text>
                  <ChevronRight size={16} color={NetHocColors.textPrimary} />
                </Pressable>
              </View>
            ) : null}
          </Card>
        )}

        <View className="pt-4">
          <Button
            label="Lưu tài liệu về thiết bị"
            disabled={!file}
            leftIcon={<Download size={18} color={NetHocColors.white} />}
            onPress={handleSave}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
