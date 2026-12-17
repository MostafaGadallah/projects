import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { StatCard } from '../../components/statistics/StatCard';
import { CategoryChart } from '../../components/statistics/CategoryChart';
import { SpendingTrendChart } from '../../components/statistics/SpendingTrendChart';
import { EmptyState } from '../../components/common/EmptyState';
import { useExpenses } from '../../context/ExpenseContext';
import { useTheme } from '../../context/ThemeContext';
import {
  calculateMonthlyTotal,
  calculateAverageTransaction,
  getLargestExpense,
  getSmallestExpense,
  calculateMonthOverMonthChange,
  calculateCategoryTotals,
} from '../../utils/calculations';
import { formatCurrency } from '../../utils/currency';
import { formatMonthYearDisplay, getCurrentMonthKey } from '../../utils/dates';
import { TabScreenProps } from '../../navigation/types';

export const StatisticsScreen: React.FC<TabScreenProps<'Statistics'>> = ({ navigation }) => {
  const { transactions } = useExpenses();
  const { theme } = useTheme();

  const currentMonthLabel = formatMonthYearDisplay(getCurrentMonthKey());
  const monthlyTotal = calculateMonthlyTotal(transactions);
  const avgExpense = calculateAverageTransaction(transactions);
  const largestTx = getLargestExpense(transactions);
  const smallestTx = getSmallestExpense(transactions);
  const momChange = calculateMonthOverMonthChange(transactions);
  const categorySummaries = calculateCategoryTotals(transactions);

  if (transactions.length === 0) {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.header}>
          <AppText variant="header" style={styles.title}>
            Analytics & Statistics
          </AppText>
          <AppText variant="bodySecondary">
            Visual insights into your spending habits
          </AppText>
        </View>

        <EmptyState
          title="No data to analyze"
          description="Record a few transactions to unlock spending breakdown charts and monthly statistics."
          actionLabel="Add Expense"
          onAction={() => navigation.navigate('AddTransaction')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <AppText variant="header" style={styles.title}>
          Analytics & Statistics
        </AppText>
        <AppText variant="bodySecondary">
          Overview for {currentMonthLabel}
        </AppText>
      </View>

      {/* Month-Over-Month Change Hero Banner */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.cardBorder,
            borderRadius: theme.borderRadius.xl,
          },
        ]}
      >
        <View style={styles.heroLeft}>
          <AppText variant="caption" style={styles.heroLabel}>
            THIS MONTH vs PREVIOUS MONTH
          </AppText>
          <AppText variant="header" style={styles.heroAmount}>
            {formatCurrency(monthlyTotal)}
          </AppText>
          <AppText variant="caption">
            Previous Month: {formatCurrency(momChange.previousTotal)}
          </AppText>
        </View>

        <View
          style={[
            styles.changeBadge,
            {
              backgroundColor: momChange.isIncrease
                ? theme.colors.errorLight
                : momChange.isDecrease
                ? theme.colors.successLight
                : theme.colors.surfaceVariant,
            },
          ]}
        >
          <AppText
            variant="body"
            bold
            color={
              momChange.isIncrease
                ? theme.colors.error
                : momChange.isDecrease
                ? theme.colors.success
                : theme.colors.textSecondary
            }
          >
            {momChange.formattedChange}
          </AppText>
        </View>
      </View>

      {/* Grid of Key Performance Indicators */}
      <View style={styles.gridRow}>
        <StatCard
          title="Average Expense"
          value={formatCurrency(avgExpense)}
          subtitle="Per transaction"
          icon="calculator-outline"
          iconColor={theme.colors.primaryText}
        />
        <StatCard
          title="Transactions"
          value={transactions.length.toString()}
          subtitle="Total recorded"
          icon="receipt-outline"
          iconColor={theme.colors.secondary}
        />
      </View>

      <View style={styles.gridRow}>
        <StatCard
          title="Largest Expense"
          value={largestTx ? formatCurrency(largestTx.amount) : '$0.00'}
          subtitle={largestTx ? largestTx.note || 'No note' : 'None'}
          icon="arrow-up-circle-outline"
          iconColor={theme.colors.error}
        />
        <StatCard
          title="Smallest Expense"
          value={smallestTx ? formatCurrency(smallestTx.amount) : '$0.00'}
          subtitle={smallestTx ? smallestTx.note || 'No note' : 'None'}
          icon="arrow-down-circle-outline"
          iconColor={theme.colors.success}
        />
      </View>

      {/* Spending Trend Bar Chart */}
      <SpendingTrendChart transactions={transactions} days={7} />

      {/* Category Breakdown Progress Distribution */}
      <CategoryChart categories={categorySummaries} />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    marginBottom: 2,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },
  heroLeft: {
    flex: 1,
  },
  heroLabel: {
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  heroAmount: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  changeBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    marginHorizontal: -4,
    marginBottom: 8,
  },
});
