import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
import { AppButton } from './AppButton';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'An unexpected error occurred while loading this section.',
  retryLabel = 'Try Again',
  onRetry,
  style,
  testID,
}: ErrorStateProps) {
  const { colors, spacing } = useTheme();

  return (
    <View style={[styles.container, style]} testID={testID}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.surfaceSelected },
        ]}
      >
        <Ionicons name="alert-circle-outline" size={40} color={colors.error} />
      </View>

      <ThemedText type="subtitle" style={styles.title}>
        {title}
      </ThemedText>

      <ThemedText
        type="default"
        themeColor="textSecondary"
        style={styles.message}
      >
        {message}
      </ThemedText>

      {onRetry && (
        <View style={{ marginTop: spacing.four }}>
          <AppButton
            title={retryLabel}
            onPress={onRetry}
            variant="outline"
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
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    textAlign: 'center',
    maxWidth: 280,
  },
});
