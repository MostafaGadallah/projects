import { lightColors, darkColors } from './colors';
import { spacing, borderRadius } from './spacing';
import { typography } from './typography';
import { Theme, ThemeMode } from '../types/theme';

export const getTheme = (mode: ThemeMode): Theme => ({
  mode,
  colors: mode === 'dark' ? darkColors : lightColors,
  spacing,
  borderRadius,
  typography,
});

export * from './colors';
export * from './spacing';
export * from './typography';
