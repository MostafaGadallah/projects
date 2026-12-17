import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SecondaryButton } from './Buttons';
import { SkeletonList } from './Skeleton';

export const LoadingState: React.FC<{ message?: string; rows?: number }> = ({
  message = 'Loading...',
  rows = 3,
}) => (
  <View style={styles.loadingContainer}>
    <Text style={styles.loadingText}>{message}</Text>
    <SkeletonList rows={rows} />
  </View>
);

export const ErrorState: React.FC<{
  message?: string;
  onRetry?: () => void;
}> = ({ message = 'Something went wrong while loading data.', onRetry }) => (
  <View style={styles.centerContainer}>
    <Text style={styles.errorTitle}>Could not load this</Text>
    <Text style={styles.errorMessage}>{message}</Text>
    {onRetry && (
      <SecondaryButton title="Try again" onPress={onRetry} style={styles.action} />
    )}
  </View>
);

export const EmptyState: React.FC<{
  title?: string;
  message?: string;
  actionTitle?: string;
  onAction?: () => void;
}> = ({
  title = 'Nothing here yet',
  message = 'There are no items to display right now.',
  actionTitle,
  onAction,
}) => (
  <View style={styles.centerContainer}>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyMessage}>{message}</Text>
    {actionTitle && onAction && (
      <SecondaryButton title={actionTitle} onPress={onAction} style={styles.action} />
    )}
  </View>
);

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    paddingTop: 16,
  },
  centerContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    gap: 8,
  },
  loadingText: {
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: 14,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 20,
  },
  action: {
    marginTop: 12,
    minWidth: 160,
  },
});
