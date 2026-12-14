import { router } from 'expo-router';
import { GraduationCap, Presentation } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth/components/SetupStepHeader';
import type { UserRole } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  description: string;
  icon: typeof GraduationCap;
}[] = [
  {
    role: 'student',
    title: 'Tôi là Sinh viên',
    description: 'Tham gia lớp, nộp bài và xem tiến độ.',
    icon: GraduationCap,
  },
  {
    role: 'lecturer',
    title: 'Tôi là Giảng viên',
    description: 'Tạo lớp, giao bài và đồng hành cùng sinh viên.',
    icon: Presentation,
  },
];

/**
 * F005 — Chọn vai trò (Thiết lập · 1 / 5)
 */
export default function SelectRoleScreen() {
  const selectedRole = useAuthStore((s) => s.onboardingDraft.role);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);

  const handleContinue = () => {
    if (!selectedRole) {
      showPreset('required', 'Chọn một vai trò để tiếp tục');
      return;
    }
    router.push(ROUTES.AUTH.SCHOOL);
  };

  return (
    <ScreenContainer className="bg-background">
      <SetupStepHeader step={1} totalSteps={5} />

      <View className="flex-1 justify-between px-5 pb-5 pt-4">
        <View className="gap-6">
          <View className="gap-1.5">
            <Text className="text-[11px] font-bold tracking-[0.8px] text-primary">
              RẤT VUI ĐƯỢC GẶP BẠN
            </Text>
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              Bạn đến với vai trò nào?
            </Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              Nét Học sẽ chuẩn bị trải nghiệm phù hợp cho bạn.
            </Text>
          </View>

          <View className="gap-3">
            {ROLE_CARDS.map((item) => {
              const active = selectedRole === item.role;
              const IconComp = item.icon;
              return (
                <Pressable
                  key={item.role}
                  onPress={() => updateOnboardingDraft({ role: item.role })}
                  className={cn(
                    'flex-row items-center gap-4 rounded-[16px] border p-4',
                    active
                      ? 'border-primary bg-primary-soft/50'
                      : 'border-border bg-surface active:bg-slate-50'
                  )}>
                  <View
                    className={cn(
                      'h-12 w-12 items-center justify-center rounded-[12px]',
                      active ? 'bg-primary' : 'bg-primary-soft'
                    )}>
                    <IconComp
                      size={24}
                      color={active ? NetHocColors.white : NetHocColors.primary}
                    />
                  </View>

                  <View className="flex-1 gap-0.5">
                    <Text className="text-[16px] font-bold text-ink-primary">{item.title}</Text>
                    <Text className="text-[13px] leading-[19px] text-ink-secondary">
                      {item.description}
                    </Text>
                  </View>

                  <View
                    className={cn(
                      'h-5 w-5 items-center justify-center rounded-full border-2',
                      active ? 'border-primary bg-primary' : 'border-slate-300 bg-surface'
                    )}>
                    {active ? <View className="h-2 w-2 rounded-full bg-white" /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text className="text-[12px] leading-[18px] text-ink-secondary">
            Bạn chỉ có thể chọn một vai trò. Thông tin hồ sơ sẽ được thiết lập ở bước tiếp theo.
          </Text>
        </View>

        <View className="gap-2">
          {!selectedRole ? (
            <Text className="text-center text-[12px] text-ink-secondary">
              Chọn một vai trò để tiếp tục
            </Text>
          ) : null}
          <Button label="Tiếp tục" onPress={handleContinue} />
        </View>
      </View>
    </ScreenContainer>
  );
}
