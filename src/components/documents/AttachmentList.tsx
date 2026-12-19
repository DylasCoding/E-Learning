import { router } from 'expo-router';
import { Download, FileText, Paperclip } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { rowsOf } from '@/features/live/format';
import { api } from '@/services/api';
import {
  downloadFile,
  extensionOf,
  listFiles,
  saveToDevice,
  VIEWABLE_MIMES,
  type FileKind,
} from '@/services/files';
import { useToastStore } from '@/store';

interface Item {
  id: string;
  name: string;
  mime: string;
  size: number | null;
  caption?: string;
}

const sizeLabel = (bytes: number | null) => {
  if (!bytes) return '';
  return bytes >= 1048576
    ? `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};
const typeLabel = (mime: string) => extensionOf(mime).toUpperCase();

function FileRow({ item, compact }: { item: Item; compact?: boolean }) {
  const showToast = useToastStore((s) => s.show);
  const [saving, setSaving] = useState(false);
  const viewable = VIEWABLE_MIMES.includes(item.mime);
  const filename = /\.[a-z0-9]{2,4}$/i.test(item.name)
    ? item.name
    : `${item.name}.${extensionOf(item.mime)}`;

  const save = async () => {
    setSaving(true);
    try {
      const file = await downloadFile(item.id, item.mime);
      const saved = await saveToDevice(file, filename);
      if (saved) showToast(`Đã tải ${filename}`, 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Không tải được tệp', 'error');
    } finally {
      setSaving(false);
    }
  };

  const open = () => {
    if (!viewable) {
      void save();
      return;
    }
    router.push({
      pathname: ROUTES.STUDENT_LESSONS.PDF,
      params: { id: item.id, fileId: item.id, mime: item.mime, title: filename },
    });
  };

  return (
    <Pressable
      onPress={open}
      className={`flex-row items-center gap-3 rounded-[12px] bg-background active:opacity-85 ${compact ? 'p-3' : 'border border-border p-3'}`}>
      <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-primary-soft">
        {item.mime === 'application/pdf' ? (
          <FileText size={18} color={NetHocColors.primary} />
        ) : (
          <Paperclip size={18} color={NetHocColors.primary} />
        )}
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[13px] font-bold text-ink-primary">
          {filename}
        </Text>
        <Text className="text-[11px] text-ink-secondary">
          {[item.caption, typeLabel(item.mime), sizeLabel(item.size)].filter(Boolean).join(' · ')}
          {viewable ? ' · Nhấn để xem' : ' · Nhấn để tải về'}
        </Text>
      </View>
      <Pressable
        onPress={save}
        disabled={saving}
        hitSlop={8}
        accessibilityLabel={`Tải ${filename} về máy`}
        className="h-9 w-9 items-center justify-center rounded-[10px] bg-surface active:bg-slate-200">
        {saving ? (
          <ActivityIndicator size="small" color={NetHocColors.primary} />
        ) : (
          <Download size={17} color={NetHocColors.primary} />
        )}
      </Pressable>
    </Pressable>
  );
}

/**
 * Real files attached to an announcement, submission… Each one opens in the viewer and has a
 * button that saves it on the phone. Shows nothing while loading, offline or when empty.
 */
export function AttachmentList({
  kind,
  resourceId,
  compact,
}: {
  kind: FileKind;
  resourceId: string;
  compact?: boolean;
}) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    if (APP_CONFIG.useMockApi) return;
    let cancelled = false;
    listFiles(kind, resourceId)
      .then((files) => {
        if (cancelled) return;
        setItems(
          rowsOf(files)
            .filter((f) => f.mime)
            .map((f) => ({ id: f.id, name: f.filename ?? 'Tep_dinh_kem', mime: f.mime!, size: f.size }))
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [kind, resourceId]);

  if (items.length === 0) return null;
  return (
    <View className="gap-2">
      {items.map((item) => (
        <FileRow key={item.id} item={item} compact={compact} />
      ))}
    </View>
  );
}

interface ApiMaterial {
  id: string;
  mime: string;
  size: number | null;
  lesson?: { title: string } | null;
}

/**
 * One document from the class's materials, e.g. the assignment guide shown on an essay.
 * Picks the material whose lesson title contains `prefer`, else the first PDF.
 */
export function ClassDocument({ classId, prefer }: { classId: string; prefer?: string }) {
  const [item, setItem] = useState<Item | null>(null);

  useEffect(() => {
    if (APP_CONFIG.useMockApi) return;
    let cancelled = false;
    api
      .get<ApiMaterial[]>(`/classes/${classId}/materials`)
      .then((rows) => {
        const list = rowsOf(rows).filter((m) => m.mime === 'application/pdf');
        const match =
          (prefer && list.find((m) => m.lesson?.title.toLowerCase().includes(prefer.toLowerCase()))) ||
          list[0];
        if (!cancelled && match)
          setItem({
            id: match.id,
            name: match.lesson?.title ?? 'Tai_lieu',
            mime: match.mime,
            size: match.size,
            caption: 'Tài liệu của GV',
          });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [classId, prefer]);

  return item ? <FileRow item={item} compact /> : null;
}
