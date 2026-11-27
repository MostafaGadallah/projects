import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { OverviewCard } from '../../components/dashboard/OverviewCard';
import { RecentTransactions } from '../../components/dashboard/RecentTransactions';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { useExpenses } from '../../context/ExpenseContext';
import {
  calculateMonthlyTotal,
  calculateCategoryTotals,
  getRecentTransactions,
  calculateMonthOverMonthChange,
} from '../../utils/calculations';
import { TabScreenProps } from '../../navigation/types';
import { Transaction } from '../../types/transaction';

export const DashboardScreen: React.FC<TabScreenProps<'Dashboard'>> = ({ navigation }) => {
  const { transactions, loading, error, refreshTransactions } = useExpenses();

  if (loading && transactions.length === 0) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading financial overview..." />
      </ScreenContainer>
    );
  }

  if (error && transactions.length === 0) {
    return (
      <ScreenContainer>
        <ErrorState message={error} onRetry={refreshTransactions} />
      </ScreenContainer>
    );
  }

  const monthlyTotal = calculateMonthlyTotal(transactions);
  const categoryTotals = calculateCategoryTotals(transactions);
  const topCategory = categoryTotals.length > 0 ? categoryTotals[0] : undefined;
  const recent = getRecentTransactions(transactions, 5);
  const momChange = calculateMonthOverMonthChange(transactions);

  const handleTransactionPress = (tx: Transaction) => {
    navigation.navigate('EditTransaction', { transactionId: tx.id });
  };

  const handleAddExpensePress = () => {
    navigation.navigate('AddTransaction');
  };

  const handleViewAllPress = () => {
    navigation.navigate('Transactions');
  };

  const handleAnalyticsPress = () => {
    navigation.navigate('Statistics');
  };

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <AppText variant="caption" style={styles.greeting}>
          WELCOME BACK
        </AppText>
        <AppText variant="header" style={styles.title}>
          Expense Overview
        </AppText>
      </View>

      <OverviewCard
        monthlyTotal={monthlyTotal}
        transactionCount={transactions.length}
        topCategory={topCategory}
        momChange={momChange}
        onAddExpensePress={handleAddExpensePress}
        onAnalyticsPress={handleAnalyticsPress}
      />

      <RecentTransactions
        transactions={recent}
        onViewAllPress={handleViewAllPress}
        onTransactionPress={handleTransactionPress}
        onAddPress={handleAddExpensePress}
      />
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
  greeting: {
    letterSpacing: 1,
    marginBottom: 2,
  },
  title: {
    fontSize: 26,
  },
});
