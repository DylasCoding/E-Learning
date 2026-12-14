import { Image, type ImageProps } from 'expo-image';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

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
    inactive: require('@/assets/figma/tab-pencil-blue.svg'),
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
  return (
    <View
      className="flex-row items-end border-t border-border bg-surface px-1 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : (options.title ?? route.name);

        const isFocused = state.index === index;
        const iconSpec = TAB_ICONS[route.name] ?? TAB_ICONS.index;
        const iconW = iconSpec.width ?? 22;
        const iconH = iconSpec.height ?? 22;

        const onPress = () => {
          if (!isFocused) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            className="flex-1 items-center justify-end gap-1">
            {iconSpec.center ? (
              <View
                className={cn(
                  '-mt-5 h-[50px] w-[50px] items-center justify-center rounded-full border bg-surface',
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
                  source={iconSpec.active}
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
                'text-[11px] font-medium',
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
