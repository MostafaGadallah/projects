import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Transaction } from '../../types/transaction';
import { getCategoryById } from '../../constants/categories';
import { formatCurrency } from '../../utils/currency';
import { formatDateDisplay } from '../../utils/dates';
import { AppText } from '../common/AppText';
import { Ionicons } from '@expo/vector-icons';

interface TransactionCardProps {
  transaction: Transaction;
  onPress?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
}

export const TransactionCard: React.FC<TransactionCardProps> = ({
  transaction,
  onPress,
  onDelete,
}) => {
  const { theme } = useTheme();
  const category = getCategoryById(transaction.categoryId);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.cardBorder,
          borderRadius: theme.borderRadius.lg,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.pressArea}
        activeOpacity={0.7}
        onPress={() => onPress && onPress(transaction)}
        accessibilityRole="button"
        accessibilityLabel={`Expense of ${formatCurrency(transaction.amount)} for ${category.name}`}
      >
      <View style={[styles.iconContainer, { backgroundColor: category.color }]}>
        <Ionicons name={category.icon} size={22} color="#FFFFFF" />
      </View>

      <View style={styles.detailsContainer}>
        <AppText variant="subtitle" style={styles.categoryTitle} numberOfLines={1}>
          {category.name}
        </AppText>
        {transaction.note ? (
          <AppText variant="bodySecondary" style={styles.noteText} numberOfLines={1}>
            {transaction.note}
          </AppText>
        ) : null}
        <AppText variant="caption" style={styles.dateText}>
          {formatDateDisplay(transaction.date)}
        </AppText>
      </View>

      <View style={styles.amountContainer}>
        <AppText variant="price" style={styles.amountText}>
          -{formatCurrency(transaction.amount)}
        </AppText>
      </View>
      </TouchableOpacity>

      {onDelete && (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => onDelete(transaction)}
          accessibilityRole="button"
          accessibilityLabel={`Delete expense ${transaction.note || category.name}`}
        >
          <Ionicons name="trash-outline" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 10,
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
    marginRight: 12,
  },
  detailsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  noteText: {
    fontSize: 13,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 12,
  },
  amountContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  amountText: {
    fontSize: 16,
    fontWeight: '700',
  },
  pressArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
});
