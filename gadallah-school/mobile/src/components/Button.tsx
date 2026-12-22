import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '../theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  fullWidth?: boolean;
};

export function Button({ title, onPress, variant = 'primary', loading, disabled, small, fullWidth }: Props) {
  const isDisabled = disabled || loading;
  const palette = {
    primary: { background: colors.primary, text: colors.textInverse, border: colors.primary },
    secondary: { background: colors.surface, text: colors.primary, border: colors.primary },
    ghost: { background: 'transparent', text: colors.textMuted, border: 'transparent' },
    danger: { background: colors.dangerSoft, text: colors.danger, border: colors.dangerSoft }
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={isDisabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        small ? styles.small : styles.regular,
        fullWidth && styles.fullWidth,
        {
          backgroundColor: palette.background,
          borderColor: palette.border,
          opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1
        }
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={palette.text} style={styles.spinner} /> : null}
        <Text style={[styles.label, small && styles.labelSmall, { color: palette.text }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  regular: { paddingVertical: 14, paddingHorizontal: spacing.lg },
  small: { paddingVertical: 8, paddingHorizontal: spacing.md },
  fullWidth: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center' },
  spinner: { marginRight: spacing.sm },
  label: { fontSize: font.body, fontWeight: '600' },
  labelSmall: { fontSize: font.small }
});
