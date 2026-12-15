import { APP_CONFIG } from '@/constants/config';
import { Redirect , router } from 'expo-router';
import { Image, type ImageProps } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { ROUTES } from '@/constants/routes';
import { SetupStepHeader } from '@/features/auth';
import type { UserRole } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  description: string;
  icon: ImageProps['source'];
}[] = [
  {
    role: 'student',
    title: 'Tôi là Sinh viên',
    description: 'Tham gia lớp, nộp bài và xem tiến độ.',
    icon: require('@/assets/figma/brand-book-blue.svg'),
  },
  {
    role: 'lecturer',
    title: 'Tôi là Giảng viên',
    description: 'Tạo lớp, giao bài và đồng hành cùng sinh viên.',
    icon: require('@/assets/figma/icon-user-blue.svg'),
  },
];

/**
 * F005 — Chọn vai trò (Thiết lập · 1 / 5) khớp Figma node 759:25726
 */
export default function SelectRoleScreen(){
  const demo = APP_CONFIG.useMockApi;
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const selectedRole = useAuthStore((s) => demo ? s.onboardingDraft.role : s.user?.role);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);

  if (!demo && !hydrated) return null;
  if (!demo && !user) return <Redirect href={ROUTES.AUTH.LOGIN} />;

  const handleContinue = () => {
    if (!selectedRole) {
      showPreset('required', 'Chọn một vai trò để tiếp tục');
      return;
    }
    router.push(ROUTES.AUTH.SCHOOL);
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-4 pt-2">
        <View className="gap-5">
          <SetupStepHeader step={1} totalSteps={5} />

          <View className="gap-2">
            <Text className="text-[12px] font-bold tracking-[0.6px] text-primary">
              RẤT VUI ĐƯỢC GẶP BẠN
            </Text>
            <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
              Bạn đến với vai trò nào?
            </Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              Nét Học sẽ chuẩn bị trải nghiệm phù hợp cho bạn.
            </Text>
          </View>

          <View className="gap-3.5 pt-1">
            {ROLE_CARDS.map((item) => {
              const active = selectedRole === item.role;
              return (
                <Pressable
                  key={item.role}
                  disabled={!demo}
                  accessibilityState={{ selected: active, disabled: !demo }}
                  onPress={() => updateOnboardingDraft({ role: item.role })}
                  className={cn(
                    'gap-3 rounded-[16px] border p-5',
                    active
                      ? 'border-2 border-primary bg-primary-soft/50'
                      : 'border-border bg-surface active:bg-slate-50'
                  )}>
                  <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                    <Image
                      source={item.icon}
                      style={{ width: 22, height: 22 }}
                      contentFit="contain"
                    />
                  </View>

                  <View className="gap-1">
                    <Text className="text-[17px] font-bold text-ink-primary">{item.title}</Text>
                    <Text className="text-[14px] leading-[20px] text-ink-secondary">
                      {item.description}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text className="text-[12px] leading-[18px] text-ink-secondary">
            {demo ? 'Bạn chỉ có thể chọn một vai trò. Thông tin hồ sơ sẽ được thiết lập ở bước tiếp theo.'
              : 'Vai trò được thiết lập khi tài khoản được tạo. Hãy tiếp tục để thiết lập hồ sơ.'}
          </Text>
        </View>

        <View className="gap-3">
          {!selectedRole ? (
            <Text className="text-center text-[12px] text-ink-secondary">
              Chọn một vai trò để tiếp tục
            </Text>
          ) : null}
          <Pressable
            onPress={handleContinue}
            className={cn(
              'h-[52px] w-full items-center justify-center rounded-[12px]',
              selectedRole ? 'bg-primary active:bg-primary-dark' : 'bg-[#afafaf]'
            )}>
            <Text
              className={cn(
                'text-[14px] font-semibold',
                selectedRole ? 'text-white' : 'text-ink-secondary'
              )}>
              Tiếp tục
            </Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
}
