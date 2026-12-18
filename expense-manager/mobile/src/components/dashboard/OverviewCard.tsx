import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from '../common/AppText';
import { formatCurrency } from '../../utils/currency';
import { formatMonthYearDisplay, getCurrentMonthKey } from '../../utils/dates';
import { Ionicons } from '@expo/vector-icons';
import { CategorySummary, MonthOverMonthResult } from '../../utils/calculations';

interface OverviewCardProps {
  monthlyTotal: number;
  transactionCount: number;
  topCategory?: CategorySummary;
  momChange?: MonthOverMonthResult;
  onAddExpensePress: () => void;
  onAnalyticsPress?: () => void;
}

export const OverviewCard: React.FC<OverviewCardProps> = ({
  monthlyTotal,
  transactionCount,
  topCategory,
  momChange,
  onAddExpensePress,
  onAnalyticsPress,
}) => {
  const { theme } = useTheme();
  const currentMonthLabel = formatMonthYearDisplay(getCurrentMonthKey());

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.cardBorder,
          borderRadius: theme.borderRadius.xl,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerTitleGroup}>
          <AppText variant="caption" style={styles.subheadText}>
            TOTAL SPENDING ({currentMonthLabel.toUpperCase()})
          </AppText>
          <AppText variant="header" style={styles.totalAmount}>
            {formatCurrency(monthlyTotal)}
          </AppText>
        </View>

        <TouchableOpacity
          style={[styles.addFab, { backgroundColor: theme.colors.primary }]}
          onPress={onAddExpensePress}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Add new expense"
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {momChange && (
        <View style={styles.momRow}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: momChange.isIncrease
                  ? theme.colors.errorLight
                  : momChange.isDecrease
                  ? theme.colors.successLight
                  : theme.colors.surfaceVariant,
              },
            ]}
          >
            <Ionicons
              name={momChange.isIncrease ? 'trending-up' : momChange.isDecrease ? 'trending-down' : 'remove-outline'}
              size={14}
              color={
                momChange.isIncrease
                  ? theme.colors.error
                  : momChange.isDecrease
                  ? theme.colors.success
                  : theme.colors.textSecondary
              }
              style={styles.badgeIcon}
            />
            <AppText
              variant="caption"
              bold
              color={
                momChange.isIncrease
                  ? theme.colors.error
                  : momChange.isDecrease
                  ? theme.colors.success
                  : theme.colors.textSecondary
              }
            >
              {momChange.formattedChange} vs last month
            </AppText>
          </View>

          {onAnalyticsPress && (
            <TouchableOpacity
              onPress={onAnalyticsPress}
              style={styles.analyticsLink}
              accessibilityRole="button"
              accessibilityLabel="View analytics"
            >
              <AppText variant="caption" color={theme.colors.primaryText} medium>
                View Analytics
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={theme.colors.primaryText} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <AppText variant="caption">Transactions</AppText>
          <AppText variant="title" style={styles.statValue}>
            {transactionCount}
          </AppText>
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: theme.colors.divider }]} />

        <View style={styles.statItem}>
          <AppText variant="caption">Top Category</AppText>
          <AppText variant="title" style={styles.statValue} numberOfLines={1}>
            {topCategory ? topCategory.categoryName : 'None'}
          </AppText>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitleGroup: {
    flex: 1,
  },
  subheadText: {
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: '700',
  },
  addFab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  momRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeIcon: {
    marginRight: 4,
  },
  analyticsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 4,
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 2,
  },
  verticalDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 16,
  },
});
