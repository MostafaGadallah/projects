import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from '../common/AppText';
import { TransactionCard } from '../transactions/TransactionCard';
import { Transaction } from '../../types/transaction';
import { EmptyState } from '../common/EmptyState';

interface RecentTransactionsProps {
  transactions: Transaction[];
  onViewAllPress: () => void;
  onTransactionPress: (transaction: Transaction) => void;
  onAddPress: () => void;
}

export const RecentTransactions: React.FC<RecentTransactionsProps> = ({
  transactions,
  onViewAllPress,
  onTransactionPress,
  onAddPress,
}) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <AppText variant="title" style={styles.sectionTitle}>
          Recent Expenses
        </AppText>
        {transactions.length > 0 && (
          <TouchableOpacity onPress={onViewAllPress} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <AppText variant="bodySecondary" color={theme.colors.primary} medium>
              View All
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      {transactions.length === 0 ? (
        <EmptyState
          title="No recent expenses"
          description="Track your daily spending by adding your first transaction."
          actionLabel="Add Expense"
          onAction={onAddPress}
        />
      ) : (
        transactions.map((tx) => (
          <TransactionCard
            key={tx.id}
            transaction={tx}
            onPress={onTransactionPress}
          />
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
});
