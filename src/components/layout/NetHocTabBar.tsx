import { Image, type ImageProps } from 'expo-image';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { cn } from '@/utils';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ICONS: Record<
  string,
  {
    active: ImageProps['source'];
    inactive: ImageProps['source'];
    center?: boolean;
    width?: number;
    height?: number;
  }
> = {
  index: {
    active: require('@/assets/figma/tab-home-active.svg'),
    inactive: require('@/assets/figma/tab-home-inactive.svg'),
    width: 22,
    height: 22,
  },
  classes: {
    active: require('@/assets/figma/tab-class-active.svg'),
    inactive: require('@/assets/figma/tab-class-inactive.svg'),
    width: 22,
    height: 22,
  },
  assignments: {
    active: require('@/assets/figma/tab-pencil-blue.svg'),
    inactive: require('@/assets/figma/tab-pencil-blue.svg'),
    center: true,
    width: 22,
    height: 22,
  },
  grading: {
    active: require('@/assets/figma/tab-pencil-blue.svg'),
    inactive: require('@/assets/figma/icon-pencil-gray.svg'),
    center: true,
    width: 22,
    height: 22,
  },
  messages: {
    active: require('@/assets/figma/tab-message-active.svg'),
    inactive: require('@/assets/figma/tab-message-inactive.svg'),
    width: 22,
    height: 22,
  },
  profile: {
    active: require('@/assets/figma/tab-profile-active.svg'),
    inactive: require('@/assets/figma/tab-profile-inactive.svg'),
    width: 17,
    height: 22,
  },
};

/**
 * Custom 5-tab bar matching Figma `ELearning / Navigation bar`:
 * Every tab keeps the exact same Figma vector shape between active (#2563EB) and inactive (#475569).
 */
export function NetHocTabBar({ state, descriptors, navigateToTab, insets }: TabBarProps) {
  return <TabItems
    bottom={insets.bottom}
    active={state.index}
    items={state.routes.map((route) => {
      const { options } = descriptors[route.key];
      return {
        name: route.name,
        label: typeof options.tabBarLabel === 'string' ? options.tabBarLabel : options.title ?? route.name,
        navigate: () => navigateToTab(route.key),
      };
    })}
  />;
}

export function TabItems({ items, active, bottom, stacked = false }: {
  items: { name: string; label: string; navigate: () => void }[];
  active: number;
  bottom: number;
  stacked?: boolean;
}) {
  const webInset = items.some(item => item.name === 'grading') ? 23 : 28;
  const safeBottom = Platform.OS === 'web' ? webInset : bottom;
  return (
    <View
      className="flex-row items-center border-t border-border bg-surface"
      style={{ height: 65 + safeBottom, paddingBottom: safeBottom }}>
      {items.map(({ name, label, navigate }, index) => {
        const isFocused = active === index;
        const iconSpec = TAB_ICONS[name] ?? TAB_ICONS.index;
        const iconW = iconSpec.width ?? 22;
        const iconH = iconSpec.height ?? 22;

        const onPress = () => {
          if (stacked || !isFocused) navigate();
        };

        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            className="flex-1 items-center justify-end gap-1">
            {iconSpec.center ? (
              <View
                className={cn(
                  'h-[44px] w-[44px] items-center justify-center rounded-full border bg-surface',
                  isFocused ? 'border-primary/40' : 'border-slate-100'
                )}
                style={{
                  shadowColor: '#2563eb',
                  shadowOpacity: isFocused ? 0.2 : 0.1,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 5,
                }}>
                <Image
                  source={name === 'grading' && active === 1 && !stacked ? iconSpec.inactive : iconSpec.active}
                  style={{ width: iconW, height: iconH }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={0}
                />
              </View>
            ) : (
              <View className="h-6 items-center justify-center">
                <Image
                  source={isFocused ? iconSpec.active : iconSpec.inactive}
                  style={{ width: iconW, height: iconH }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={0}
                />
              </View>
            )}

            <Text
              className={cn(
                'text-[10px] font-medium',
                isFocused ? 'font-semibold text-primary' : 'text-ink-secondary'
              )}
              numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
