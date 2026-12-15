import { APP_CONFIG } from '@/constants/config';
import { Redirect, router } from 'expo-router';
import { Check, ChevronRight, CircleAlert, Home, Search } from 'lucide-react-native';
import { useState } from 'react';
import { useResource } from '@/services/api/resources';
import { Result } from '@/components/layout/Resource';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button, BottomSheet, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { SetupStepHeader } from '@/features/auth';
import { useAuthStore } from '@/store';
import { cn } from '@/utils';

const FIGMA_SCHOOLS = [
  { id: 'vku', name: 'Đại học Việt – Hàn (VKU)', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'dut', name: 'ĐH Bách khoa Đà Nẵng', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'dtu', name: 'Đại học Duy Tân', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'due', name: 'ĐH Kinh tế Đà Nẵng', city: 'Đà Nẵng', level: 'Đại học' },
  { id: 'uit', name: 'ĐH Công nghệ Thông tin (UIT)', city: 'TP. Hồ Chí Minh', level: 'Đại học' },
];

const LEVELS = ['Đại học', 'Cao đẳng', 'THPT'];

type School = { id: string; name: string; city?: string | null; level?: string | null };

export default function SelectSchoolScreen() {
  const demo = APP_CONFIG.useMockApi;
  const user = useAuthStore((s) => s.user);
  const ready = useAuthStore((s) => s.hydrated);
  const draft = useAuthStore((s) => s.onboardingDraft);
  const update = useAuthStore((s) => s.updateOnboardingDraft);
  const [manual, enter] = useState(false);
  const [saved, confirm] = useState(false);
  const [text, type] = useState('');
  const [city, setCity] = useState(demo ? 'Đà Nẵng' : '');
  const [level, setLevel] = useState(demo ? 'Đại học' : '');
  const [manualName, setName] = useState('');
  const [manualCity, changeCity] = useState('');
  const [manualLevel, changeLevel] = useState('');
  const [error, setError] = useState('');
  const [selector, choose] = useState<'city' | 'level' | null>(null);
  const [skip, page] = useState(0);
  const q = text.trim();
  const searched = !!q || !!city || !!level;
  const params = new URLSearchParams({ skip: String(skip), take: '50' });
  if (q) params.set('search', q);
  if (city) params.set('city', city);
  if (level) params.set('level', level);
  const schools = useResource<School[]>(
    '/schools?' + params.toString(),
    !demo && searched && !manual,
  );
  const filters = useResource<{ cities: string[]; levels: string[] }>('/schools/filters', !demo);
  const rows = demo
    ? FIGMA_SCHOOLS.filter(
        (s) =>
          (!city || s.city === city) &&
          (!level || s.level === level) &&
          (!q || s.name.toLowerCase().includes(q.toLowerCase())),
      )
    : (schools.data ?? []);
  const loading = !demo && searched && schools.isLoading;
  const missing = searched && !loading && !rows.length && !schools.error && !skip;
  const cities = demo
    ? [...new Set(FIGMA_SCHOOLS.map((s) => s.city))]
    : (filters.data?.cities ?? []);
  const levels = demo ? [...LEVELS] : (filters.data?.levels ?? []);
  const selected = (s: School) => (demo ? draft.school === s.name : draft.schoolId === s.id);
  const active = rows.some(selected);
  if (!demo && !ready) return null;
  if (!demo && !user) return <Redirect href={ROUTES.AUTH.LOGIN} />;
  function select(key: 'city' | 'level', value: string) {
    if (manual) {
      if (key === 'city') changeCity(value);
      else changeLevel(value);
      confirm(false);
    } else {
      page(0);
      if (key === 'city') setCity(value);
      else setLevel(value);
    }
    choose(null);
  }
  function filter(key: 'city' | 'level') {
    const label = key === 'city' ? 'Tỉnh / Thành phố' : 'Bậc đào tạo';
    const value = key === 'city' ? city : level;
    const icon = (
      <View
        style={{
          marginHorizontal: 4,
          borderTopWidth: 6,
          borderTopColor: NetHocColors.primary,
          borderLeftWidth: 6,
          borderRightWidth: 6,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
        }}
      />
    );
    if (manual)
      return (
        <TextField
          label={label}
          value={key === 'city' ? manualCity : manualLevel}
          onChangeText={(v) => select(key, v)}
          maxLength={160}
          rightIcon={
            <Pressable
              hitSlop={10}
              accessibilityLabel={'Chọn ' + label}
              onPress={() => choose(key)}
            >
              {icon}
            </Pressable>
          }
        />
      );
    return (
      <View className="flex-1 gap-1.5">
        <Text className="text-[13px] font-semibold leading-[18px] text-ink-primary">{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => choose(key)}
          className="h-12 flex-row items-center justify-between rounded-xl border border-border bg-surface px-3"
        >
          <Text
            className={cn('flex-1 text-[14px]', value ? 'text-ink-primary' : 'text-ink-secondary')}
            numberOfLines={1}
          >
            {value || label}
          </Text>
          {icon}
        </Pressable>
      </View>
    );
  }
  function back() {
    if (manual) {
      enter(false);
      confirm(false);
      setError('');
    } else if (router.canGoBack()) router.back();
    else router.replace(ROUTES.AUTH.ROLE);
  }
  function next() {
    if (manual && !saved) {
      if (!manualName.trim()) {
        setError('Vui lòng nhập tên trường của bạn.');
        return;
      }
      update({
        school: manualName.trim(),
        schoolId: undefined,
        schoolCity: manualCity.trim(),
        schoolLevel: manualLevel.trim(),
      });
      confirm(true);
    } else if (manual || active) router.push(ROUTES.AUTH.PROFILE_SETUP);
  }
  function startManual() {
    setName(q);
    changeCity(city);
    changeLevel(level);
    enter(true);
    confirm(false);
  }
  return (
    <ScreenContainer bottomSafeArea>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 44,
        }}
      >
        <View className="gap-3">
          <SetupStepHeader step={2} onBack={back} />
          <View className="gap-2">
            <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.6px] text-ink-primary">
              {manual ? 'Nhập tên trường' : 'Trường của bạn'}
            </Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              {manual
                ? 'Nhập đúng tên trường để giảng viên và sinh viên tìm thấy nhau.'
                : (demo ? draft.role : user?.role) === 'lecturer'
                  ? 'Chọn trường nơi bạn đang giảng dạy.'
                  : 'Chọn trường bạn đang học hoặc dạy.'}
            </Text>
          </View>
          <TextField
            label={manual ? 'Tên trường' : 'Tìm trường'}
            value={manual ? manualName : text}
            maxLength={160}
            onChangeText={(v) => {
              if (manual) {
                setName(v);
                setError('');
                confirm(false);
              } else {
                type(v);
                page(0);
              }
            }}
            inputWrapperClassName="mt-[2px]"
            leftIcon={<Search size={20} color={NetHocColors.primary} />}
            helperText={manual && !saved ? 'Nhập tên đầy đủ của trường.' : undefined}
            errorText={
              manual ? error || undefined : missing ? 'Không tìm thấy kết quả phù hợp.' : undefined
            }
          />
          {manual ? (
            <>
              {filter('city')}
              {filter('level')}
            </>
          ) : (
            <View className="flex-row gap-3">
              {filter('city')}
              {filter('level')}
            </View>
          )}
          {manual ? (
            saved ? (
              <View className="flex-row gap-3 rounded-[16px] border border-border bg-surface p-[15px]">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-success-soft">
                  <Check size={20} color={NetHocColors.success} />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-[14px] font-semibold text-success">
                    Đã lưu trường thủ công
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-ink-secondary">
                    Tên trường đã được ghi nhận. Nét Học sẽ xem xét và bổ sung sau.
                  </Text>
                </View>
                <Pressable hitSlop={8} onPress={() => confirm(false)}>
                  <Text className="text-primary">×</Text>
                </Pressable>
              </View>
            ) : (
              <Text className="text-[13px] leading-[19px] text-ink-secondary">
                Thông tin trường sẽ được xem xét và bổ sung vào danh sách Nét Học.
              </Text>
            )
          ) : !searched ? (
            <View className="items-center gap-3 rounded-[16px] border border-border bg-surface p-6">
              <Text className="text-[16px] font-semibold text-ink-primary">
                Nhập tên trường để tìm kiếm
              </Text>
              <Text className="text-center text-[14px] leading-[21px] text-ink-secondary">
                Gõ tên trường hoặc lọc theo tỉnh/thành phố và bậc đào tạo.
              </Text>
            </View>
          ) : loading ? (
            <View className="flex-row items-center gap-3 rounded-[16px] bg-surface p-5">
              <ActivityIndicator color={NetHocColors.primary} />
              <View className="gap-1">
                <Text className="text-[14px] font-medium text-ink-primary">Đang tìm trường...</Text>
                <Text className="text-[12px] text-ink-secondary">Vui lòng chờ trong giây lát.</Text>
              </View>
            </View>
          ) : schools.error ? (
            <Result query={schools}>{() => null}</Result>
          ) : missing ? (
            <View className="flex-row gap-3 rounded-[16px] border border-border bg-surface p-[15px]">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-danger-soft">
                <CircleAlert size={20} color={NetHocColors.error} />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[14px] font-semibold text-danger">Không tìm thấy trường</Text>
                <Text className="text-[13px] leading-[18px] text-ink-secondary">
                  Không có trường nào khớp với từ khóa này. Thử tên khác hoặc nhập thủ công.
                </Text>
              </View>
              <Pressable
                hitSlop={8}
                accessibilityLabel="Xóa tìm kiếm"
                onPress={() => {
                  type('');
                  setCity('');
                  setLevel('');
                }}
              >
                <Text className="text-primary">×</Text>
              </Pressable>
            </View>
          ) : (
            <View className="gap-2">
              <Text className="text-[12px] font-semibold leading-[17px] text-ink-secondary">
                {skip + rows.length}
                {rows.length === 50 ? '+' : ''} trường phù hợp
              </Text>
              {rows.map((s) => {
                const chosen = selected(s);
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                    key={s.id}
                    onPress={() =>
                      update({
                        school: s.name,
                        schoolId: demo ? undefined : s.id,
                        schoolCity: undefined,
                        schoolLevel: undefined,
                      })
                    }
                    className={cn(
                      'min-h-[76px] flex-row items-center gap-3 rounded-[12px] py-3',
                      chosen
                        ? 'border-2 border-primary bg-primary-soft px-[14px]'
                        : 'border border-border bg-surface px-[15px]',
                    )}
                  >
                    <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-soft">
                      <Home size={20} color={NetHocColors.primary} />
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                        {s.name}
                      </Text>
                      <Text className="text-[12px] leading-[17px] text-ink-secondary">
                        {[s.city, s.level].filter(Boolean).join(' · ') || 'Trường trong danh sách'}
                      </Text>
                    </View>
                    {chosen ? (
                      <View className="h-4 w-4 items-center justify-center rounded-full bg-primary">
                        <Check size={12} color="white" />
                      </View>
                    ) : (
                      <ChevronRight size={18} color={NetHocColors.primary} />
                    )}
                  </Pressable>
                );
              })}
              {skip > 0 && (
                <Button label="Trang trước" variant="ghost" onPress={() => page(skip - 50)} />
              )}
              {rows.length === 50 && (
                <Button label="Trang sau" variant="ghost" onPress={() => page(skip + 50)} />
              )}
            </View>
          )}
        </View>
        <View className="gap-3 pt-5">
          {!manual && (
            <Button
              label={missing ? 'Nhập trường thủ công' : 'Không tìm thấy trường'}
              variant="ghost"
              size="sm"
              onPress={startManual}
            />
          )}
          <Button
            label={manual && !saved ? 'Xác nhận' : 'Tiếp tục'}
            disabled={!manual && (!active || loading || !!schools.error)}
            variant={!manual && !active ? 'secondary' : 'primary'}
            style={
              !manual && !active
                ? { backgroundColor: '#afafaf', opacity: 1, borderWidth: 0 }
                : undefined
            }
            onPress={next}
          />
          {manual && !saved && (
            <Button label="Quay lại tìm kiếm" variant="ghost" size="md" onPress={back} />
          )}
        </View>
      </ScrollView>
      <BottomSheet
        visible={!!selector}
        scrollable
        title={selector === 'city' ? 'Tỉnh / Thành phố' : 'Bậc đào tạo'}
        onClose={() => choose(null)}
      >
        {filters.error ? (
          <Result query={filters}>{() => null}</Result>
        ) : (
          <View className="gap-1">
            <Button
              label="Tất cả"
              variant="ghost"
              onPress={() => selector && select(selector, '')}
            />
            {(selector === 'city' ? cities : levels).map((value) => (
              <Button
                key={value}
                label={value}
                variant="ghost"
                onPress={() => selector && select(selector, value)}
              />
            ))}
          </View>
        )}
      </BottomSheet>
    </ScreenContainer>
  );
}
