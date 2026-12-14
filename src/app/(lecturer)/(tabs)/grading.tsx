import { CheckSquare } from 'lucide-react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';

export default function LecturerGradingTab() {
  return (
    <ScreenContainer>
      <AppHeader title="Hàng đợi chấm bài" showBack={false} />
      <EmptyState
        icon={<CheckSquare size={28} color={NetHocColors.primary} />}
        title="Module 8 — Chấm bài (F077)"
        description="Sẽ được triển khai đầy đủ ở Phase 7."
      />
    </ScreenContainer>
  );
}
