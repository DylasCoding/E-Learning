import { Reading } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { ChevronLeft, ChevronRight, Download, FileText } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, Card, ErrorState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

const TOTAL_PAGES = 12;

/**
 * F027 (Xem PDF / slide · Trang 3/12) & F027-E (Lỗi tải PDF)
 */
export default function PdfLessonScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <Reading format="pdf" />;
}
function DemoScreen() {
  const [page, setPage] = useState(3);
  const [hasError, setHasError] = useState(false);
  const showPreset = useToastStore((s) => s.showPreset);

  return (
    <ScreenContainer className="bg-background">
      <AppHeader
        title="Xem PDF / Slide"
        subtitle={`Trang ${page} / ${TOTAL_PAGES}`}
        rightSlot={
          <Pressable
            onPress={() => setHasError((e) => !e)}
            className="rounded-[10px] border border-border bg-background px-2.5 py-1.5">
            <Text className="text-[11px] font-semibold text-ink-secondary">
              {hasError ? 'Bình thường' : 'Test lỗi'}
            </Text>
          </Pressable>
        }
      />

      <View className="flex-1 justify-between px-5 pb-5 pt-4">
        {hasError ? (
          <Card className="my-auto">
            <ErrorState
              title="Không thể tải tệp PDF"
              description="Tệp Slide phân tích User Journey đang gặp sự cố kết nối. Vui lòng thử tải lại."
              onRetry={() => setHasError(false)}
            />
          </Card>
        ) : (
          <Card className="flex-1 justify-between bg-surface p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <FileText size={18} color={NetHocColors.primary} />
                <Text className="text-[13px] font-semibold text-primary">
                  Slide_User_Journey.pdf
                </Text>
              </View>
              <Text className="text-[12px] font-semibold text-ink-secondary">
                {page} / {TOTAL_PAGES}
              </Text>
            </View>

            <View className="my-6 flex-1 items-center justify-center rounded-[16px] border border-dashed border-border bg-background p-6">
              <Text className="text-[12px] font-bold tracking-[0.8px] text-primary">
                TRANG {page} / {TOTAL_PAGES}
              </Text>
              <Text className="mt-2 text-center text-[20px] font-bold text-ink-primary">
                Bản đồ hành trình người dùng (User Journey Map)
              </Text>
              <Text className="mt-3 text-center text-[13px] leading-[21px] text-ink-secondary">
                Minh họa trực quan 5 giai đoạn tương tác của sinh viên trên Nét Học: Khám phá → Vào
                lớp → Học bài → Làm bài tập → Xem tiến độ.
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Pressable
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                className="flex-row items-center gap-1 rounded-[10px] border border-border px-3 py-2">
                <ChevronLeft size={16} color={NetHocColors.textPrimary} />
                <Text className="text-[13px] font-semibold text-ink-primary">Trang trước</Text>
              </Pressable>

              <Pressable
                disabled={page >= TOTAL_PAGES}
                onPress={() => setPage((p) => Math.min(TOTAL_PAGES, p + 1))}
                className="flex-row items-center gap-1 rounded-[10px] border border-border px-3 py-2">
                <Text className="text-[13px] font-semibold text-ink-primary">Trang sau</Text>
                <ChevronRight size={16} color={NetHocColors.textPrimary} />
              </Pressable>
            </View>
          </Card>
        )}

        <View className="pt-4">
          <Button
            label="Lưu tài liệu về thiết bị"
            leftIcon={<Download size={18} color={NetHocColors.white} />}
            onPress={() => showPreset('pdf')}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
