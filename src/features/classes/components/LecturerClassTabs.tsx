import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabItems } from '@/components/layout/NetHocTabBar';
import { ROUTES as R } from '@/constants/routes';

const tabs = [
  ['index', 'Trang chủ', R.LECTURER_TABS.HOME],
  ['classes', 'Lớp học', R.LECTURER_TABS.CLASSES],
  ['grading', 'Chấm bài', R.LECTURER_TABS.GRADING],
  ['messages', 'Tin nhắn', R.LECTURER_TABS.MESSAGES],
  ['profile', 'Cá nhân', R.LECTURER_TABS.PROFILE],
] as const;

export function LecturerClassTabs() {
  const insets = useSafeAreaInsets();
  return <TabItems stacked bottom={insets.bottom} active={1}
    items={tabs.map(([name, label, path]) => ({ name, label, navigate: () => router.replace(path) }))} />;
}
