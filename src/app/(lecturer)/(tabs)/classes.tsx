import { BookOpen } from 'lucide-react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';

export default function LecturerClassesTab() {
  return (
    <ScreenContainer>
      <AppHeader title="Lớp học giảng dạy" showBack={false} />
      <EmptyState
        icon={<BookOpen size={28} color={NetHocColors.primary} />}
        title="Module 6 — Lớp học GV (F052)"
        description="Sẽ được triển khai đầy đủ ở Phase 6."
      />
    </ScreenContainer>
  );
}
