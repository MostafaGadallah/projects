import React, { useMemo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { useExpenses } from '../../context/ExpenseContext';
import { useTheme } from '../../context/ThemeContext';
import { calculateCategoryTotals, CategorySummary } from '../../utils/calculations';
import { formatCurrency } from '../../utils/currency';
import { TabScreenProps } from '../../navigation/types';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/common/EmptyState';

export const CategoriesScreen: React.FC<TabScreenProps<'Categories'>> = ({ navigation }) => {
  const { transactions } = useExpenses();
  const { theme } = useTheme();

  const categorySummaries = useMemo(() => {
    return calculateCategoryTotals(transactions);
  }, [transactions]);

  const handleCategoryPress = (categoryId: string) => {
    navigation.navigate('Transactions', { categoryId });
  };

  const renderItem = ({ item }: { item: CategorySummary }) => (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.cardBorder,
          borderRadius: theme.borderRadius.lg,
        },
      ]}
      onPress={() => handleCategoryPress(item.categoryId)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Category ${item.categoryName}, total spent ${formatCurrency(item.total)}`}
    >
      <View style={[styles.iconContainer, { backgroundColor: item.color }]}>
        <Ionicons name={item.icon as any} size={22} color="#FFFFFF" />
      </View>

      <View style={styles.detailsContainer}>
        <View style={styles.titleRow}>
          <AppText variant="subtitle" style={styles.categoryName}>
            {item.categoryName}
          </AppText>
          <AppText variant="price" style={styles.amount}>
            {formatCurrency(item.total)}
          </AppText>
        </View>

        <View style={styles.subRow}>
          <AppText variant="caption">
            {item.count} {item.count === 1 ? 'transaction' : 'transactions'}
          </AppText>
          <AppText variant="caption" bold color={theme.colors.primaryText}>
            {item.percentage}% of total
          </AppText>
        </View>

        <View style={[styles.progressBarBg, { backgroundColor: theme.colors.surfaceVariant }]}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${Math.min(item.percentage, 100)}%`,
                backgroundColor: item.color,
              },
            ]}
          />
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScreenContainer scrollable={false}>
      <View style={styles.header}>
        <AppText variant="header" style={styles.title}>
          Categories
        </AppText>
        <AppText variant="bodySecondary">
          Breakdown of your spending by category
        </AppText>
      </View>

      {categorySummaries.length === 0 ? (
        <EmptyState
          title="No spending to break down yet"
          description="Add your first expense and its share of the total will show up here."
          icon="pie-chart-outline"
          actionLabel="Add Expense"
          onAction={() => navigation.navigate('AddTransaction')}
        />
      ) : (
        <FlatList
          data={categorySummaries}
          renderItem={renderItem}
          keyExtractor={(item) => item.categoryId}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingVertical: 16,
  },
  title: {
    fontSize: 26,
    marginBottom: 4,
  },
  listContent: {
    paddingBottom: 24,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  detailsContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    width: '100%',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
});
