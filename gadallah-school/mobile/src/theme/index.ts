import { Platform } from 'react-native';

export const colors = {
  primary: '#0F766E',
  primaryDark: '#0B4F4A',
  primarySoft: '#E6F4F1',
  accent: '#D97706',
  accentSoft: '#FDF3E3',
  background: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceMuted: '#F0F2F5',
  border: '#E3E6EA',
  text: '#111827',
  textMuted: '#6B7280',
  textInverse: '#FFFFFF',
  success: '#047857',
  successSoft: '#E7F6EF',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#1D4ED8',
  infoSoft: '#E0E7FF'
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

export const font = { h1: 26, h2: 20, h3: 17, body: 15, small: 13, tiny: 11 };

export const shadow: any = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }
  },
  android: { elevation: 2 },
  default: { boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)' }
});
