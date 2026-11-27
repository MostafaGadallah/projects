import React from 'react';
import { View, type ViewProps } from 'react-native';
import { ThemeColorKey } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedViewProps = ViewProps & {
  type?: ThemeColorKey;
};

export function ThemedView({ style, type = 'background', ...otherProps }: ThemedViewProps) {
  const { colors } = useTheme();

  return <View style={[{ backgroundColor: colors[type] }, style]} {...otherProps} />;
}
