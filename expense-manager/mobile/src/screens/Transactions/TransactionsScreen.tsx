import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { TransactionCard } from '../../components/transactions/TransactionCard';
import { TransactionFilters } from '../../components/transactions/TransactionFilters';
import { TransactionDetailModal } from '../../components/transactions/TransactionDetailModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useExpenses } from '../../context/ExpenseContext';
import { useTheme } from '../../context/ThemeContext';
import { filterTransactions, SortOption } from '../../utils/calculations';
import { Transaction, TransactionFilter } from '../../types/transaction';
import { TabScreenProps } from '../../navigation/types';
import { AppButton } from '../../components/common/AppButton';

export const TransactionsScreen: React.FC<TabScreenProps<'Transactions'>> = ({
  navigation,
  route,
}) => {
  const { transactions, loading, error, refreshTransactions, deleteTransaction } = useExpenses();
  const { theme } = useTheme();

  const [filter, setFilter] = useState<TransactionFilter>({
    searchQuery: route.params?.searchQuery || '',
    categoryId: route.params?.categoryId || 'all',
  });

  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [selectedForDetail, setSelectedForDetail] = useState<Transaction | null>(null);
  const [selectedForDelete, setSelectedForDelete] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredTransactions = useMemo(() => {
    return filterTransactions(transactions, filter, sortBy);
  }, [transactions, filter, sortBy]);

  const handleResetFilter = () => {
    setFilter({ searchQuery: '', categoryId: 'all' });
    setSortBy('newest');
  };

  const handleTransactionPress = (tx: Transaction) => {
    setSelectedForDetail(tx);
  };

  const handleEditFromModal = (tx: Transaction) => {
    navigation.navigate('EditTransaction', { transactionId: tx.id });
  };

  const handleDeleteRequest = (tx: Transaction) => {
    setSelectedForDelete(tx);
  };

  const handleConfirmDelete = async () => {
    if (!selectedForDelete) return;
    try {
      setIsDeleting(true);
      await deleteTransaction(selectedForDelete.id);
    } catch (err) {
      console.error('Delete transaction failed:', err);
    } finally {
      setIsDeleting(false);
      setSelectedForDelete(null);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => (
      <TransactionCard
        transaction={item}
        onPress={handleTransactionPress}
        onDelete={handleDeleteRequest}
      />
    ),
    []
  );

  const keyExtractor = useCallback((item: Transaction) => item.id, []);

  return (
    <ScreenContainer scrollable={false}>
      <View style={styles.headerRow}>
        <AppText variant="header" style={styles.title}>
          Transactions
        </AppText>
        <AppButton
          title="Add"
          icon="add"
          variant="primary"
          fullWidth={false}
          style={styles.addButton}
          onPress={() => navigation.navigate('AddTransaction')}
        />
      </View>

      <TransactionFilters
        filter={filter}
        sortBy={sortBy}
        onFilterChange={setFilter}
        onSortChange={setSortBy}
        onResetFilter={handleResetFilter}
      />

      {loading && transactions.length === 0 ? (
        <LoadingState message="Loading transactions..." />
      ) : error && transactions.length === 0 ? (
        <ErrorState message={error} onRetry={refreshTransactions} />
      ) : (
        <FlatList
          data={filteredTransactions}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refreshTransactions}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title={
                filter.searchQuery || (filter.categoryId && filter.categoryId !== 'all')
                  ? 'No matching expenses'
                  : 'No expenses yet'
              }
              description={
                filter.searchQuery || (filter.categoryId && filter.categoryId !== 'all')
                  ? 'Try resetting your search query, sorting, or category filter.'
                  : 'Tap the Add button to record your first expense.'
              }
              actionLabel={
                filter.searchQuery || (filter.categoryId && filter.categoryId !== 'all')
                  ? 'Reset Filters'
                  : 'Add Expense'
              }
              onAction={
                filter.searchQuery || (filter.categoryId && filter.categoryId !== 'all')
                  ? handleResetFilter
                  : () => navigation.navigate('AddTransaction')
              }
            />
          }
        />
      )}

      {/* Transaction Detail Inspector Modal */}
      <TransactionDetailModal
        transaction={selectedForDetail}
        visible={!!selectedForDetail}
        onClose={() => setSelectedForDetail(null)}
        onEdit={handleEditFromModal}
        onDelete={handleDeleteRequest}
      />

      {/* Confirmation Dialog for Deletion */}
      <ConfirmDialog
        visible={!!selectedForDelete}
        title="Delete Expense?"
        message="Are you sure you want to delete this expense? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isDanger
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setSelectedForDelete(null)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  title: {
    fontSize: 26,
  },
  addButton: {
    paddingHorizontal: 16,
    minHeight: 38,
  },
  listContent: {
    paddingBottom: 24,
    flexGrow: 1,
  },
});
