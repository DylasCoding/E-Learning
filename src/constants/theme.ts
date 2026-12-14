/**
 * Design tokens extracted directly from Figma `UI (Fixed Test)` — Nét Học Design System.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const NetHocColors = {
  primary: '#2563eb',
  primarySoft: '#dbeafe',
  primaryDark: '#1d4ed8',
  background: '#f8fafc',
  surface: '#ffffff',
  border: '#e2e8f0',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  black40: '#afafaf',
  white: '#ffffff',
  success: '#15803d',
  successSoft: '#dcfce7',
  warning: '#a45309',
  warningSoft: '#fef3c7',
  error: '#b91c1c',
  errorSoft: '#fee2e2',
  toastBg: '#171c29',
  toastSuccess: '#59d98c',
  toastWarning: '#fbbf24',
  toastError: '#f87171',
} as const;

export const Colors = {
  light: {
    text: NetHocColors.textPrimary,
    background: NetHocColors.background,
    backgroundElement: '#F0F0F3',
    backgroundSelected: NetHocColors.primarySoft,
    textSecondary: NetHocColors.textSecondary,
    primary: NetHocColors.primary,
    surface: NetHocColors.surface,
    border: NetHocColors.border,
  },
  dark: {
    text: '#f8fafc',
    background: '#0f172a',
    backgroundElement: '#1e293b',
    backgroundSelected: '#1e3a8a',
    textSecondary: '#94a3b8',
    primary: '#3b82f6',
    surface: '#1e293b',
    border: '#334155',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'Inter_400Regular',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'Inter_400Regular',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Radii = {
  sm: 8,
  control: 12,
  card: 16,
  sheet: 20,
  pill: 999,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  screenX: 20,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
