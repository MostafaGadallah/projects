import React from 'react';
import { Text, TextProps, StyleSheet, TextStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

export type TextVariant =
  | 'header'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'bodySecondary'
  | 'caption'
  | 'label'
  | 'price'
  | 'error';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  bold?: boolean;
  semibold?: boolean;
  medium?: boolean;
}

export const AppText: React.FC<AppTextProps> = ({
  children,
  variant = 'body',
  color,
  align,
  bold,
  semibold,
  medium,
  style,
  ...props
}) => {
  const { theme } = useTheme();

  const getVariantStyle = (): TextStyle => {
    switch (variant) {
      case 'header':
        return {
          fontSize: theme.typography.sizes.title,
          fontWeight: theme.typography.weights.bold,
          color: theme.colors.text,
        };
      case 'title':
        return {
          fontSize: theme.typography.sizes.xxl,
          fontWeight: theme.typography.weights.semibold,
          color: theme.colors.text,
        };
      case 'subtitle':
        return {
          fontSize: theme.typography.sizes.lg,
          fontWeight: theme.typography.weights.medium,
          color: theme.colors.textSecondary,
        };
      case 'body':
        return {
          fontSize: theme.typography.sizes.md,
          fontWeight: theme.typography.weights.regular,
          color: theme.colors.text,
        };
      case 'bodySecondary':
        return {
          fontSize: theme.typography.sizes.sm,
          fontWeight: theme.typography.weights.regular,
          color: theme.colors.textSecondary,
        };
      case 'caption':
        return {
          fontSize: theme.typography.sizes.xs,
          fontWeight: theme.typography.weights.regular,
          color: theme.colors.textMuted,
        };
      case 'label':
        return {
          fontSize: theme.typography.sizes.sm,
          fontWeight: theme.typography.weights.medium,
          color: theme.colors.textSecondary,
        };
      case 'price':
        return {
          fontSize: theme.typography.sizes.xl,
          fontWeight: theme.typography.weights.bold,
          color: theme.colors.text,
        };
      case 'error':
        return {
          fontSize: theme.typography.sizes.xs,
          fontWeight: theme.typography.weights.medium,
          color: theme.colors.error,
        };
      default:
        return {
          fontSize: theme.typography.sizes.md,
          color: theme.colors.text,
        };
    }
  };

  const textStyle: TextStyle = {
    ...getVariantStyle(),
    ...(color ? { color } : {}),
    ...(align ? { textAlign: align } : {}),
    ...(bold ? { fontWeight: '700' } : {}),
    ...(semibold ? { fontWeight: '600' } : {}),
    ...(medium ? { fontWeight: '500' } : {}),
  };

  return (
    <Text style={[textStyle, style]} accessibilityRole="text" {...props}>
      {children}
    </Text>
  );
};
