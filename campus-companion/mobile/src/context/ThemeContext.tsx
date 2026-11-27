import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';
import { Colors, ThemeColors, ThemeMode, Spacing, Typography, BorderRadius, Shadows } from '@/constants/theme';
import { getItem, setItem } from '@/storage/storage';
import { STORAGE_KEYS } from '@/constants/storageKeys';

export interface ThemeContextType {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => Promise<void>;
  isDark: boolean;
  colors: ThemeColors;
  spacing: typeof Spacing;
  typography: typeof Typography;
  borderRadius: typeof BorderRadius;
  shadows: typeof Shadows;
}

export const ThemeContext = createContext<ThemeContextType>({
  mode: 'system',
  setMode: async () => {},
  isDark: false,
  colors: Colors.light,
  spacing: Spacing,
  typography: Typography,
  borderRadius: BorderRadius,
  shadows: Shadows,
});

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const systemColorScheme = useSystemColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    async function loadThemePreference() {
      try {
        const storedMode = await getItem<ThemeMode>(STORAGE_KEYS.THEME_MODE);
        if (storedMode && (storedMode === 'light' || storedMode === 'dark' || storedMode === 'system')) {
          setModeState(storedMode);
        }
      } catch (error) {
        console.error('Failed to load theme mode preference', error);
      }
    }
    loadThemePreference();
  }, []);

  const setMode = async (newMode: ThemeMode) => {
    setModeState(newMode);
    await setItem(STORAGE_KEYS.THEME_MODE, newMode);
  };

  const activeScheme = mode === 'system' ? systemColorScheme || 'light' : mode;
  const isDark = activeScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <ThemeContext.Provider
      value={{
        mode,
        setMode,
        isDark,
        colors,
        spacing: Spacing,
        typography: Typography,
        borderRadius: BorderRadius,
        shadows: Shadows,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
