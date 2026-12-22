import { Platform } from 'react-native';

// Colours come from the school's logo: deep green, gold and black on white.
// The green is a shade darker than the wreath so white text on a button keeps
// its contrast; the gold is an accent, never small text.
export const colors = {
  primary: '#0A6B30',
  primaryDark: '#054E22',
  primarySoft: '#E7F4EB',
  accent: '#C08A12',
  accentSoft: '#FBF1DA',
  background: '#F7F7F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F1EE',
  border: '#E4E4DE',
  text: '#1F1B1F',
  textMuted: '#6B6B6B',
  textInverse: '#FFFFFF',
  success: '#0A6B30',
  successSoft: '#E7F4EB',
  warning: '#B45309',
  warningSoft: '#FDF1D8',
  danger: '#B3261E',
  dangerSoft: '#FBE3E1',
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
