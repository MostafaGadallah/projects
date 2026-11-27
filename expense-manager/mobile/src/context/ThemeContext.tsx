import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { Theme, ThemeMode } from '../types/theme';
import { getTheme } from '../theme';
import { storage } from '../storage/storage';
import { STORAGE_KEYS } from '../constants/storageKeys';

interface ThemeContextType {
  theme: Theme;
  mode: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(systemScheme === 'dark' ? 'dark' : 'light');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      const savedMode = await storage.getItem<ThemeMode | null>(STORAGE_KEYS.THEME_MODE, null);
      if (savedMode === 'light' || savedMode === 'dark') {
        setMode(savedMode);
      }
      setIsLoaded(true);
    };
    loadTheme();
  }, []);

  const toggleTheme = async () => {
    const nextMode: ThemeMode = mode === 'light' ? 'dark' : 'light';
    setMode(nextMode);
    await storage.setItem(STORAGE_KEYS.THEME_MODE, nextMode);
  };

  const setThemeMode = async (newMode: ThemeMode) => {
    setMode(newMode);
    await storage.setItem(STORAGE_KEYS.THEME_MODE, newMode);
  };

  const theme = getTheme(mode);

  return (
    <ThemeContext.Provider value={{ theme, mode, toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
