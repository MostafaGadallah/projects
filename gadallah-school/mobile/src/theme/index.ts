import { Platform } from 'react-native';

// Colours come from the school's logo, used as a system rather than one wall
// of green: a warm off-white page, the deep green only for the header, primary
// buttons and active states, and the logo gold for a single small accent.
export const colors = {
  primary: '#0F2E22',
  primaryDark: '#08170F',
  primarySoft: '#E8EFE9',
  accent: '#C9A227',
  accentSoft: '#F7F0D9',
  background: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceMuted: '#F1EDE5',
  border: '#E3DED2',
  text: '#141210',
  textMuted: '#6B665C',
  textInverse: '#FBF9F3',
  success: '#1B5E3F',
  successSoft: '#E6F0EA',
  warning: '#8A5A12',
  warningSoft: '#F7EFD9',
  danger: '#A3302A',
  dangerSoft: '#F8E4E1',
  info: '#1D4ED8',
  infoSoft: '#E3E8FA'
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
