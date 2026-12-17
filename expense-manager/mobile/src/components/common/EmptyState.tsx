import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { AppButton } from './AppButton';
import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No expenses found',
  description = 'Add your first transaction to start tracking your finances.',
  icon = 'wallet-outline',
  actionLabel,
  onAction,
  style,
}) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: theme.colors.primaryLight },
        ]}
      >
        <Ionicons name={icon} size={40} color={theme.colors.primaryText} />
      </View>
      <AppText variant="title" style={styles.title} align="center">
        {title}
      </AppText>
      <AppText variant="bodySecondary" style={styles.description} align="center">
        {description}
      </AppText>
      {actionLabel && onAction && (
        <AppButton
          title={actionLabel}
          onPress={onAction}
          variant="primary"
          style={styles.button}
          fullWidth={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 'auto',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    marginBottom: 8,
  },
  description: {
    marginBottom: 20,
    maxWidth: 280,
  },
  button: {
    paddingHorizontal: 24,
  },
});
