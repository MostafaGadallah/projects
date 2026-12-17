import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
  View,
} from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';

export interface AppButtonProps {
  title?: string;
  children?: React.ReactNode;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}

export function AppButton({
  title,
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = true,
  icon,
  style,
  textStyle,
  testID,
}: AppButtonProps) {
  const { colors, spacing, borderRadius, typography } = useTheme();

  const isInteractive = !disabled && !loading;

  const handlePress = () => {
    if (isInteractive && onPress) {
      onPress();
    }
  };

  const getBackgroundColor = (): string => {
    if (disabled) return colors.surfaceSelected;
    switch (variant) {
      case 'primary':
        return colors.primary;
      case 'secondary':
        return colors.surfaceSelected;
      case 'outline':
        return 'transparent';
      case 'danger':
        return colors.error;
      default:
        return colors.primary;
    }
  };

  const getBorderColor = (): string => {
    if (variant === 'outline') {
      return disabled ? colors.border : colors.primary;
    }
    return 'transparent';
  };

  const getTextColor = (): string => {
    if (disabled) return colors.textMuted;
    switch (variant) {
      case 'primary':
      case 'danger':
        return '#FFFFFF';
      case 'secondary':
        return colors.text;
      case 'outline':
        return colors.primary;
      default:
        return '#FFFFFF';
    }
  };

  const getPadding = () => {
    switch (size) {
      case 'sm':
        return { minHeight: 44, justifyContent: 'center' as const, paddingVertical: spacing.two, paddingHorizontal: spacing.three };
      case 'lg':
        return { minHeight: 44, justifyContent: 'center' as const, paddingVertical: spacing.four, paddingHorizontal: spacing.six };
      case 'md':
      default:
        return { minHeight: 44, justifyContent: 'center' as const, paddingVertical: spacing.three, paddingHorizontal: spacing.four };
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'sm':
        return typography.sizes.sm;
      case 'lg':
        return typography.sizes.lg;
      case 'md':
      default:
        return typography.sizes.md;
    }
  };

  const buttonStyles: StyleProp<ViewStyle> = [
    styles.base,
    getPadding(),
    {
      backgroundColor: getBackgroundColor(),
      borderColor: getBorderColor(),
      borderWidth: variant === 'outline' ? 1.5 : 0,
      borderRadius: borderRadius.md,
      alignSelf: fullWidth ? 'stretch' : 'auto',
      opacity: disabled ? 0.6 : 1,
    },
    style,
  ];

  const contentColor = getTextColor();

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      disabled={!isInteractive}
      style={buttonStyles}
      accessibilityRole="button"
      accessibilityState={{ disabled: !isInteractive, busy: loading }}
      testID={testID}
    >
      {loading ? (
        <ActivityIndicator size="small" color={contentColor} />
      ) : (
        <View style={styles.contentRow}>
          {icon && <View style={styles.iconContainer}>{icon}</View>}
          {title ? (
            <ThemedText
              style={[
                styles.label,
                {
                  color: contentColor,
                  fontSize: getFontSize(),
                  fontWeight: typography.weights.semibold,
                },
                textStyle,
              ]}
            >
              {title}
            </ThemedText>
          ) : (
            children
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  label: {
    textAlign: 'center',
  },
});
