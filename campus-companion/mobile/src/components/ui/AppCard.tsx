import React from 'react';
import { View, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/use-theme';

export interface AppCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  variant?: 'flat' | 'outlined' | 'elevated';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppCard({
  children,
  onPress,
  padding = 'md',
  variant = 'outlined',
  style,
  testID,
}: AppCardProps) {
  const { colors, spacing, borderRadius, shadows } = useTheme();

  const getPadding = (): number => {
    switch (padding) {
      case 'none':
        return 0;
      case 'sm':
        return spacing.two;
      case 'lg':
        return spacing.five;
      case 'md':
      default:
        return spacing.four;
    }
  };

  const getCardStyle = (): ViewStyle => {
    const base: ViewStyle = {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      padding: getPadding(),
    };

    if (variant === 'outlined') {
      base.borderWidth = 1;
      base.borderColor = colors.border;
    } else if (variant === 'elevated') {
      Object.assign(base, shadows.md);
    } else if (variant === 'flat') {
      base.backgroundColor = colors.backgroundElement;
    }

    return base;
  };

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPress}
        style={[getCardStyle(), style]}
        testID={testID}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[getCardStyle(), style]} testID={testID}>
      {children}
    </View>
  );
}
