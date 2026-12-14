import { BookOpen } from 'lucide-react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';

export default function StudentClassesTab() {
  return (
    <ScreenContainer>
      <AppHeader title="Lớp học của tôi" showBack={false} />
      <EmptyState
        icon={<BookOpen size={28} color={NetHocColors.primary} />}
        title="Module 2 — Lớp học (F014)"
        description="Sẽ được triển khai đầy đủ ở Phase 2."
      />
    </ScreenContainer>
  );
}
