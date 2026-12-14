import { ClipboardList } from 'lucide-react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';

export default function StudentAssignmentsTab() {
  return (
    <ScreenContainer>
      <AppHeader title="Bài tập & Kiểm tra" showBack={false} />
      <EmptyState
        icon={<ClipboardList size={28} color={NetHocColors.primary} />}
        title="Module 4 — Bài tập (F031)"
        description="Sẽ được triển khai đầy đủ ở Phase 4."
      />
    </ScreenContainer>
  );
}
