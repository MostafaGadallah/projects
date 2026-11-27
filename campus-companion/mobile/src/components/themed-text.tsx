import React from 'react';
import { Platform, StyleSheet, Text, type TextProps } from 'react-native';
import { Fonts, ThemeColorKey, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'caption' | 'link' | 'code';
  themeColor?: ThemeColorKey;
};

export function ThemedText({ style, type = 'default', themeColor = 'text', ...rest }: ThemedTextProps) {
  const { colors } = useTheme();

  return (
    <Text
      style={[
        { color: colors[themeColor] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'subtitle' && styles.subtitle,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'caption' && styles.caption,
        type === 'link' && { ...styles.link, color: colors.primary },
        type === 'code' && styles.code,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  caption: {
    fontSize: Typography.sizes.xs,
    lineHeight: Typography.lineHeights.xs,
    fontWeight: Typography.weights.regular,
  },
  small: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.sm,
    fontWeight: Typography.weights.medium,
  },
  smallBold: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.sm,
    fontWeight: Typography.weights.bold,
  },
  default: {
    fontSize: Typography.sizes.md,
    lineHeight: Typography.lineHeights.md,
    fontWeight: Typography.weights.regular,
  },
  title: {
    fontSize: Typography.sizes.title,
    lineHeight: Typography.lineHeights.title,
    fontWeight: Typography.weights.bold,
  },
  subtitle: {
    fontSize: Typography.sizes.xxl,
    lineHeight: Typography.lineHeights.xxl,
    fontWeight: Typography.weights.semibold,
  },
  link: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.sm,
    fontWeight: Typography.weights.semibold,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: '700' }) ?? '500',
    fontSize: Typography.sizes.xs,
  },
});
