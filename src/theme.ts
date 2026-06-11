import { useAppStore } from './store';

// Common tokens
export const staticColors = {
  primary: '#FF7E5F',
  secondary: '#00C9FF',
  error: '#FF6464',
  success: '#4ADE80',
  warning: '#FBBF24',
  tertiary: '#9333ea',
  staticWhite: '#FFFFFF',
  staticBlack: '#000000',
  transparent: 'transparent',
};

export const lightColors = {
  ...staticColors,
  background: '#F9FAFB',
  surface: '#FFFFFF',
  onPrimary: '#FFFFFF',
  onSecondary: '#FFFFFF',
  onBackground: '#111827',
  onSurface: '#111827',
  onSurfaceVariant: '#6B7280',
  primaryContainer: 'rgba(255, 126, 95, 0.1)',
  secondaryContainer: 'rgba(0, 201, 255, 0.1)',
  surfaceContainer: '#F3F4F6',
  surfaceContainerHigh: '#E5E7EB',
  surfaceContainerLow: '#F9FAFB',
  tertiaryContainer: 'rgba(147, 51, 234, 0.1)',
  border: 'rgba(0,0,0,0.1)',
  borderLight: 'rgba(0,0,0,0.05)',
  white: '#111827', // Inverted for light mode text
  black: '#FFFFFF', // Inverted for light mode backgrounds
};

export const darkColors = {
  ...staticColors,
  background: '#121214',
  surface: '#1A1A1C',
  onPrimary: '#FFFFFF',
  onSecondary: '#FFFFFF',
  onBackground: '#FFFFFF',
  onSurface: '#E0E0E0',
  onSurfaceVariant: '#A0A0A0',
  primaryContainer: 'rgba(255, 126, 95, 0.1)',
  secondaryContainer: 'rgba(0, 201, 255, 0.1)',
  surfaceContainer: '#222225',
  surfaceContainerHigh: '#2A2A2E',
  surfaceContainerLow: '#1E1E20',
  tertiaryContainer: 'rgba(219, 184, 255, 0.1)',
  border: 'rgba(255,255,255,0.1)',
  borderLight: 'rgba(255,255,255,0.05)',
  white: '#FFFFFF',
  black: '#000000',
};

export const royalGoldColors = {
  ...darkColors,
  primary: '#FFD700',
  primaryContainer: 'rgba(255, 215, 0, 0.1)',
  surfaceContainer: '#1F1A00',
  surfaceContainerHigh: '#2A2400',
  border: 'rgba(255,215,0,0.15)',
};

export const midnightBlueColors = {
  ...darkColors,
  primary: '#3b82f6',
  primaryContainer: 'rgba(59, 130, 246, 0.1)',
  surfaceContainer: '#0B172A',
  surfaceContainerHigh: '#15243B',
  border: 'rgba(59,130,246,0.15)',
};

export const emeraldGreenColors = {
  ...darkColors,
  primary: '#10b981',
  primaryContainer: 'rgba(16, 185, 129, 0.1)',
  surfaceContainer: '#021811',
  surfaceContainerHigh: '#052A1E',
  border: 'rgba(16,185,129,0.15)',
};

export const platinumSilverColors = {
  ...darkColors,
  primary: '#e5e7eb',
  primaryContainer: 'rgba(229, 231, 235, 0.1)',
  surfaceContainer: '#18181b',
  surfaceContainerHigh: '#27272a',
  border: 'rgba(229,231,235,0.15)',
};

// Legacy fallback for files that haven't migrated yet
export const colors = lightColors;

// Theme Milan
export function useTheme() {
  const theme = useAppStore(state => state.theme);
  switch (theme) {
    case 'royalGold': return royalGoldColors;
    case 'midnightBlue': return midnightBlueColors;
    case 'emeraldGreen': return emeraldGreenColors;
    case 'platinumSilver': return platinumSilverColors;
    case 'dark': return darkColors;
    case 'light': default: return lightColors;
  }
}

export const spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 24, '3xl': 32, '4xl': 48,
};

export const fontSize = {
  xs: 10, sm: 12, base: 14, md: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36,
};

export const fontWeight = {
  normal: '400' as const, medium: '500' as const, semibold: '600' as const, bold: '700' as const, extrabold: '800' as const, black: '900' as const,
};

export const borderRadius = {
  sm: 4, md: 8, lg: 12, xl: 16, '2xl': 20, '3xl': 24, '4xl': 32, full: 9999,
};
