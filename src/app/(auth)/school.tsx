import { APP_CONFIG } from '@/constants/config';
import { Redirect , router } from 'expo-router';
import { Check, ChevronDown, ChevronRight, Home, Search } from 'lucide-react-native';
import { useState } from 'react';
import { useResource } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, EmptyState, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth';
import { useAuthStore, useToastStore } from '@/store';
import { cn } from '@/utils';

const FIGMA_SCHOOLS = [
  { id: 'vku', name: 'Đại học Việt – Hàn (VKU)', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'dut', name: 'ĐH Bách khoa Đà Nẵng', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'dtu', name: 'Đại học Duy Tân', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'due', name: 'ĐH Kinh tế Đà Nẵng', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'uit', name: 'ĐH Công nghệ Thông tin (UIT)', city: 'TP. Hồ Chí Minh', level: 'Đại học' },
];

const CITIES = ['Đà Nẵng', 'TP. Hồ Chí Minh', 'Tất cả'] as const;
const LEVELS = ['Đại học', 'Cao đẳng', 'THPT'] as const;

/**
 * F006 — Chọn trường (Thiết lập · 2 / 5) khớp Figma node 759:25806
 */
export default function SelectSchoolScreen(){
  const demo = APP_CONFIG.useMockApi;
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const schools = useResource<{ id: string; name: string }[]>('/schools', !demo);
  const selectedSchool = useAuthStore((s) => s.onboardingDraft.school);
  const updateOnboardingDraft = useAuthStore((s) => s.updateOnboardingDraft);
  const showPreset = useToastStore((s) => s.showPreset);

  const [query, setQuery] = useState('');
  const [cityIdx, setCityIdx] = useState(0);
  const [levelIdx, setLevelIdx] = useState(0);
  const [manualMode, setManualMode] = useState(false);
  const [manualName, setManualName] = useState('');
  const [errorText, setErrorText] = useState<string | undefined>();

  const city = demo ? CITIES[cityIdx] : 'Tất cả';
  const level = demo ? LEVELS[levelIdx] : 'Tất cả';
  const q = query.trim().toLowerCase();
  const filtered = demo ? FIGMA_SCHOOLS.filter((s) => {
    return (city === 'Tất cả' || s.city === city) && s.level === level &&
      (!q || s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q));
  }) : (schools.data ?? []).filter((s) => s.name.toLowerCase().includes(q)).map((s) => ({
    ...s, city: '', level: '',
  }));

  if (!demo && !hydrated) return null;
  if (!demo && !user) return <Redirect href={ROUTES.AUTH.LOGIN} />;

  const handleConfirmManual = () => {
    if (!manualName.trim()) {
      setErrorText('Vui lòng nhập tên trường của bạn.');
      showPreset('required');
      return;
    }
    updateOnboardingDraft({ school: manualName.trim(), schoolId: undefined });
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
      updateOnboardingDraft({ school: activeSchool, schoolId: undefined });
    }
    router.push(ROUTES.AUTH.PROFILE_SETUP);
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-4 pt-2">
        <View className="flex-1 gap-4">
          <SetupStepHeader step={2} totalSteps={5} />

          <View className="gap-1.5">
            <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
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
                    label="Quay lại"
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
                label="Tìm trường"
                value={query}
                onChangeText={setQuery}
                placeholder="Đại học"
                leftIcon={<Search size={18} color={NetHocColors.primary} />}
                errorText={errorText}
              />

              {/* 2 side-by-side filter dropdowns matching Figma F006 */}
              <View className="flex-row gap-3">
                <View className="flex-1 gap-1.5">
                  <Text className="text-[13px] font-semibold text-ink-primary">
                    Tỉnh / Thành phố
                  </Text>
                  <Pressable
                    disabled={!demo}
                    onPress={() => setCityIdx((i) => (i + 1) % CITIES.length)}
                    className="h-[46px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-3.5">
                    <Text className="text-[14px] text-ink-primary" numberOfLines={1}>
                      {city}
                    </Text>
                    <ChevronDown size={16} color={NetHocColors.primary} />
                  </Pressable>
                </View>

                <View className="flex-1 gap-1.5">
                  <Text className="text-[13px] font-semibold text-ink-primary">Bậc đào tạo</Text>
                  <Pressable
                    disabled={!demo}
                    onPress={() => setLevelIdx((i) => (i + 1) % LEVELS.length)}
                    className="h-[46px] flex-row items-center justify-between rounded-[12px] border border-border bg-surface px-3.5">
                    <Text className="text-[14px] text-ink-primary" numberOfLines={1}>
                      {level}
                    </Text>
                    <ChevronDown size={16} color={NetHocColors.primary} />
                  </Pressable>
                </View>
              </View>

              <Text className="text-[13px] font-medium text-ink-secondary">
                {filtered.length} trường phù hợp
              </Text>

              <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                {!demo && schools.error ? <Result query={schools}>{() => null}</Result>
                  : !demo && schools.isLoading ? <Text>Đang tải danh sách trường…</Text>
                  : filtered.length === 0 ? (
                  <EmptyState
                    icon={<Home size={26} color={NetHocColors.primary} />}
                    title="Không tìm thấy trường phù hợp"
                    description="Thử từ khóa khác hoặc nhập tên trường thủ công."
                    actionLabel="Nhập trường thủ công"
                    onAction={() => {
                      setManualMode(true);
                      setManualName(query);
                    }}
                  />
                ) : (
                  <View className="gap-3 pb-2">
                    {filtered.map((school) => {
                      const active = selectedSchool === school.name;
                      return (
                        <Pressable
                          key={school.id}
                          onPress={() => {
                            updateOnboardingDraft({ school: school.name, schoolId: demo ? undefined : school.id });
                            setErrorText(undefined);
                          }}
                          className={cn(
                            'flex-row items-center gap-3.5 rounded-[16px] border p-4',
                            active
                              ? 'border-2 border-primary bg-primary-soft/65'
                              : 'border-border bg-surface active:bg-slate-50'
                          )}>
                          <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft">
                            <Home size={20} color={NetHocColors.primary} />
                          </View>
                          <View className="flex-1 gap-0.5">
                            <Text className="text-[15px] font-bold text-ink-primary">
                              {school.name}
                            </Text>
                            <Text className="text-[12px] text-ink-secondary">
                              {demo ? school.city + ' · ' + school.level : 'Trường trong danh sách'}
                            </Text>
                          </View>
                          {active ? (
                            <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                              <Check size={14} color={NetHocColors.white} strokeWidth={2.5} />
                            </View>
                          ) : (
                            <ChevronRight size={18} color={NetHocColors.primary} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            </>
          )}
        </View>

        <View className="gap-2 pt-3">
          {!manualMode ? (
            <Button
              label="Không tìm thấy trường"
              variant="ghost"
              size="sm"
              onPress={() => {
                setManualMode(true);
                setManualName(query);
              }}
            />
          ) : null}
          <Button label="Tiếp tục" onPress={handleContinue} />
        </View>
      </View>
    </ScreenContainer>
  );
}
