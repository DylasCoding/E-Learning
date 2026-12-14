import { router } from 'expo-router';
import { Building2, Check, PlusCircle, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, EmptyState, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth/components/SetupStepHeader';
import { useMockDbStore } from '@/mocks';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

/**
 * F006 — Chọn trường (Thiết lập · 2 / 5)
 * Hỗ trợ tìm kiếm, trạng thái rỗng, nhập trường thủ công & validation.
 */
export default function SelectSchoolScreen() {
  const schools = useMockDbStore((s) => s.schools);
  const selectedSchool = useAuthStore((s) => s.onboardingDraft.school);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);

  const [query, setQuery] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [manualName, setManualName] = useState('');
  const [errorText, setErrorText] = useState<string | undefined>();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.shortName.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q)
    );
  }, [query, schools]);

  const handleConfirmManual = () => {
    if (!manualName.trim()) {
      setErrorText('Vui lòng nhập tên trường của bạn.');
      showPreset('required');
      return;
    }
    updateOnboardingDraft({ school: manualName.trim() });
    setManualMode(false);
    setErrorText(undefined);
  };

  const handleContinue = () => {
    const activeSchool = manualMode ? manualName.trim() : selectedSchool.trim();
    if (!activeSchool) {
      setErrorText('Vui lòng chọn hoặc nhập tên trường để tiếp tục.');
      showPreset('required');
      return;
    }
    if (manualMode) {
      updateOnboardingDraft({ school: activeSchool });
    }
    router.push(ROUTES.AUTH.PROFILE_SETUP);
  };

  return (
    <ScreenContainer className="bg-background">
      <SetupStepHeader step={2} totalSteps={5} />

      <View className="flex-1 justify-between px-5 pb-5 pt-4">
        <View className="flex-1 gap-4">
          <View className="gap-1.5">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              Trường của bạn
            </Text>
            <Text className="text-[14px] text-ink-secondary">
              Chọn trường bạn đang học hoặc dạy.
            </Text>
          </View>

          {manualMode ? (
            <View className="gap-4 rounded-[16px] border border-border bg-surface p-4">
              <TextField
                label="Tên trường (nhập thủ công)"
                required
                value={manualName}
                onChangeText={(v) => {
                  setManualName(v);
                  if (errorText) setErrorText(undefined);
                }}
                placeholder="Ví dụ: Trường ĐH Sư phạm Đà Nẵng"
                errorText={errorText}
              />
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Button
                    label="Quay lại danh sách"
                    variant="secondary"
                    size="md"
                    onPress={() => {
                      setManualMode(false);
                      setErrorText(undefined);
                    }}
                  />
                </View>
                <View className="flex-1">
                  <Button label="Lưu tên trường" size="md" onPress={handleConfirmManual} />
                </View>
              </View>
            </View>
          ) : (
            <>
              <TextField
                value={query}
                onChangeText={setQuery}
                placeholder="Tìm tên trường, mã trường hoặc thành phố..."
                leftIcon={<Search size={18} color={NetHocColors.textSecondary} />}
                errorText={errorText}
              />

              <View className="flex-row items-center justify-between">
                <Text className="text-[12px] font-semibold text-ink-secondary">
                  {filtered.length} trường phù hợp
                </Text>
                <Pressable
                  onPress={() => {
                    setManualMode(true);
                    setManualName(query);
                  }}
                  className="flex-row items-center gap-1">
                  <PlusCircle size={14} color={NetHocColors.primary} />
                  <Text className="text-[12px] font-semibold text-primary">
                    Không tìm thấy trường
                  </Text>
                </Pressable>
              </View>

              <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                {filtered.length === 0 ? (
                  <EmptyState
                    icon={<Building2 size={28} color={NetHocColors.primary} />}
                    title="Không tìm thấy trường phù hợp"
                    description="Bạn có thể nhập tên trường thủ công để tiếp tục thiết lập."
                    actionLabel="Nhập trường thủ công"
                    onAction={() => {
                      setManualMode(true);
                      setManualName(query);
                    }}
                  />
                ) : (
                  <View className="gap-2.5 pb-4">
                    {selectedSchool && !schools.some((s) => s.name === selectedSchool) ? (
                      <View className="flex-row items-center gap-3 rounded-[14px] border border-primary bg-primary-soft/50 p-3.5">
                        <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-primary">
                          <Building2 size={18} color={NetHocColors.white} />
                        </View>
                        <View className="flex-1">
                          <Text className="text-[14px] font-semibold text-ink-primary">
                            {selectedSchool}
                          </Text>
                          <Text className="text-[12px] text-primary">Đã nhập thủ công</Text>
                        </View>
                        <Check size={18} color={NetHocColors.primary} />
                      </View>
                    ) : null}

                    {filtered.map((school) => {
                      const active = selectedSchool === school.name;
                      return (
                        <Pressable
                          key={school.id}
                          onPress={() => {
                            updateOnboardingDraft({ school: school.name });
                            setErrorText(undefined);
                          }}
                          className={cn(
                            'flex-row items-center gap-3 rounded-[14px] border p-3.5',
                            active
                              ? 'border-primary bg-primary-soft/50'
                              : 'border-border bg-surface active:bg-slate-50'
                          )}>
                          <View
                            className={cn(
                              'h-10 w-10 items-center justify-center rounded-[10px]',
                              active ? 'bg-primary' : 'bg-slate-100'
                            )}>
                            <Building2
                              size={18}
                              color={active ? NetHocColors.white : NetHocColors.textSecondary}
                            />
                          </View>
                          <View className="flex-1">
                            <Text className="text-[14px] font-semibold text-ink-primary">
                              {school.name}
                            </Text>
                            <Text className="text-[12px] text-ink-secondary">
                              {school.shortName} · {school.city}
                            </Text>
                          </View>
                          {active ? <Check size={18} color={NetHocColors.primary} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            </>
          )}
        </View>

        <View className="pt-3">
          <Button label="Tiếp tục" onPress={handleContinue} />
        </View>
      </View>
    </ScreenContainer>
  );
}
