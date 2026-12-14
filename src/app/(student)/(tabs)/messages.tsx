import { MessageSquare } from 'lucide-react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, EmptyState } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';

export default function StudentMessagesTab() {
  return (
    <ScreenContainer>
      <AppHeader title="Tin nhắn" showBack={false} />
      <EmptyState
        icon={<MessageSquare size={28} color={NetHocColors.primary} />}
        title="Module 10 — Tin nhắn & Hỏi đáp (F087)"
        description="Sẽ được triển khai đầy đủ ở Phase 8."
      />
    </ScreenContainer>
  );
}
