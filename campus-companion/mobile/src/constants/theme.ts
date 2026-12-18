import { Platform } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primaryText: string;
  background: string;
  surface: string;
  surfaceSelected: string;
  backgroundElement: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  card: string;
  success: string;
  warning: string;
  error: string;
  info: string;
}

export const Colors: { light: ThemeColors; dark: ThemeColors } = {
  light: {
    primary: '#1167BE',
    primaryText: '#1167BE',
    primaryLight: '#E6F2FE',
    primaryDark: '#1765B2',
    background: '#F8F9FA',
    surface: '#FFFFFF',
    surfaceSelected: '#EDF2F7',
    backgroundElement: '#F0F0F3',
    text: '#1A202C',
    textSecondary: '#4A5568',
    textMuted: '#5F6B7A',
    border: '#E2E8F0',
    card: '#FFFFFF',
    success: '#38A169',
    warning: '#DD6B20',
    error: '#C53030',
    info: '#3182CE',
  },
  dark: {
    primary: '#3B9EFF',
    primaryText: '#7CBBFF',
    primaryLight: '#1E3A5F',
    primaryDark: '#1765B2',
    background: '#121212',
    surface: '#1E1E1E',
    surfaceSelected: '#2A2D32',
    backgroundElement: '#212225',
    text: '#F7FAFC',
    textSecondary: '#A0AEC0',
    textMuted: '#A0AEC0',
    border: '#2D3748',
    card: '#1E1E1E',
    success: '#48BB78',
    warning: '#ED8936',
    error: '#F56565',
    info: '#63B3ED',
  },
};

export type ThemeColorKey = keyof ThemeColors;

export const Typography = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    title: 30,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeights: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 26,
    xl: 28,
    xxl: 32,
    title: 38,
  },
} as const;

export const Spacing = {
  zero: 0,
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 24,
  six: 32,
  seven: 48,
  eight: 64,
} as const;

export const BorderRadius = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
});

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
