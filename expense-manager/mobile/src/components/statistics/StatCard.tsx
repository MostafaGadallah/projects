import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from '../common/AppText';
import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  badgeText?: string;
  badgeVariant?: 'positive' | 'negative' | 'neutral';
  icon: ComponentProps<typeof Ionicons>['name'];
  iconColor?: string;
  style?: ViewStyle;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  badgeText,
  badgeVariant = 'neutral',
  icon,
  iconColor,
  style,
}) => {
  const { theme } = useTheme();

  const getBadgeStyle = () => {
    switch (badgeVariant) {
      case 'positive':
        return {
          bg: theme.colors.errorLight,
          text: theme.colors.error,
        };
      case 'negative':
        return {
          bg: theme.colors.successLight,
          text: theme.colors.success,
        };
      default:
        return {
          bg: theme.colors.surfaceVariant,
          text: theme.colors.textSecondary,
        };
    }
  };

  const badgeTheme = getBadgeStyle();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.cardBorder,
          borderRadius: theme.borderRadius.lg,
        },
        style,
      ]}
    >
      <View style={styles.topRow}>
        <AppText variant="caption" style={styles.titleText}>
          {title.toUpperCase()}
        </AppText>
        <View
          style={[
            styles.iconBox,
            { backgroundColor: iconColor ? `${iconColor}15` : theme.colors.primaryLight },
          ]}
        >
          <Ionicons
            name={icon}
            size={18}
            color={iconColor || theme.colors.primaryText}
          />
        </View>
      </View>

      <AppText variant="header" style={styles.valueText} numberOfLines={1}>
        {value}
      </AppText>

      <View style={styles.bottomRow}>
        {subtitle && (
          <AppText variant="caption" style={styles.subtitleText}>
            {subtitle}
          </AppText>
        )}
        {badgeText && (
          <View style={[styles.badge, { backgroundColor: badgeTheme.bg }]}>
            <AppText variant="caption" bold color={badgeTheme.text} style={styles.badgeText}>
              {badgeText}
            </AppText>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    flex: 1,
    minWidth: 140,
    margin: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleText: {
    letterSpacing: 0.5,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subtitleText: {
    fontSize: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 11,
  },
});
