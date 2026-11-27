import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
import { AppButton } from './AppButton';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  style,
  testID,
}: EmptyStateProps) {
  const { spacing } = useTheme();

  return (
    <View style={[styles.container, style]} testID={testID}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}

      <ThemedText type="subtitle" style={styles.title}>
        {title}
      </ThemedText>

      {description && (
        <ThemedText
          type="default"
          themeColor="textSecondary"
          style={styles.description}
        >
          {description}
        </ThemedText>
      )}

      {actionLabel && onAction && (
        <View style={{ marginTop: spacing.four }}>
          <AppButton
            title={actionLabel}
            onPress={onAction}
            variant="primary"
            fullWidth={false}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginBottom: 16,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    textAlign: 'center',
    maxWidth: 280,
  },
});
