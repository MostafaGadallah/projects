import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SecondaryButton } from './Buttons';

export const LoadingState: React.FC<{ message?: string }> = ({
  message = 'Loading...',
}) => (
  <View style={styles.centerContainer}>
    <ActivityIndicator size="large" color="#2563EB" />
    <Text style={styles.loadingText}>{message}</Text>
  </View>
);

export const ErrorState: React.FC<{
  message?: string;
  onRetry?: () => void;
}> = ({ message = 'Something went wrong while loading data.', onRetry }) => (
  <View style={styles.centerContainer}>
    <Text style={styles.icon}>⚠️</Text>
    <Text style={styles.errorTitle}>Error</Text>
    <Text style={styles.errorMessage}>{message}</Text>
    {onRetry && (
      <SecondaryButton
        title="Try Again"
        onPress={onRetry}
        style={{ marginTop: 16 }}
      />
    )}
  </View>
);

export const EmptyState: React.FC<{
  title?: string;
  message?: string;
  actionTitle?: string;
  onAction?: () => void;
}> = ({
  title = 'No Data Available',
  message = 'There are no items to display right now.',
  actionTitle,
  onAction,
}) => (
  <View style={styles.centerContainer}>
    <Text style={styles.icon}>📦</Text>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyMessage}>{message}</Text>
    {actionTitle && onAction && (
      <SecondaryButton
        title={actionTitle}
        onPress={onAction}
        style={{ marginTop: 16 }}
      />
    )}
  </View>
);

const styles = StyleSheet.create({
  centerContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  icon: {
    fontSize: 40,
    marginBottom: 12,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 4,
  },
  errorMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  emptyMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});
