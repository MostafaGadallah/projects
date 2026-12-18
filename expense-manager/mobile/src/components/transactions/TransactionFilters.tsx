import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppInput } from '../common/AppInput';
import { AppText } from '../common/AppText';
import { DEFAULT_CATEGORIES } from '../../constants/categories';
import { TransactionFilter } from '../../types/transaction';
import { SortOption } from '../../utils/calculations';
import { Ionicons } from '@expo/vector-icons';

interface TransactionFiltersProps {
  filter: TransactionFilter;
  sortBy: SortOption;
  onFilterChange: (updatedFilter: TransactionFilter) => void;
  onSortChange: (sortOption: SortOption) => void;
  onResetFilter: () => void;
}

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'newest', label: 'Newest First' },
  { id: 'oldest', label: 'Oldest First' },
  { id: 'highest', label: 'Highest Amount' },
  { id: 'lowest', label: 'Lowest Amount' },
];

export const TransactionFilters: React.FC<TransactionFiltersProps> = ({
  filter,
  sortBy,
  onFilterChange,
  onSortChange,
  onResetFilter,
}) => {
  const { theme } = useTheme();

  const activeCategory = filter.categoryId || 'all';
  const hasActiveFilters =
    (filter.searchQuery && filter.searchQuery.length > 0) ||
    (filter.categoryId && filter.categoryId !== 'all') ||
    filter.month ||
    sortBy !== 'newest';

  return (
    <View style={styles.container}>
      <AppInput
        placeholder="Search note or category..."
        value={filter.searchQuery || ''}
        onChangeText={(text) => onFilterChange({ ...filter, searchQuery: text })}
        leftIcon="search-outline"
        rightIcon={filter.searchQuery ? 'close-circle' : undefined}
        onRightIconPress={() => onFilterChange({ ...filter, searchQuery: '' })}
        containerStyle={styles.searchInput}
      />

      {/* Sorting bar */}
      <View style={styles.sortRow}>
        <AppText variant="caption" style={styles.sortLabel}>
          SORT BY:
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortScroll}>
          {SORT_OPTIONS.map((opt) => {
            const isSelected = sortBy === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.sortChip,
                  {
                    backgroundColor: isSelected ? theme.colors.primaryLight : theme.colors.inputBg,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.inputBorder,
                    borderRadius: theme.borderRadius.sm,
                  },
                ]}
                onPress={() => onSortChange(opt.id)}
              >
                <AppText
                  variant="caption"
                  medium
                  color={isSelected ? theme.colors.primaryText : theme.colors.textSecondary}
                >
                  {opt.label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Category Pills */}
      <View style={styles.categoriesRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <TouchableOpacity
            style={[
              styles.pill,
              {
                backgroundColor:
                  activeCategory === 'all' ? theme.colors.primary : theme.colors.surfaceVariant,
                borderRadius: theme.borderRadius.full,
              },
            ]}
            onPress={() => onFilterChange({ ...filter, categoryId: 'all' })}
          >
            <AppText
              variant="caption"
              medium
              color={activeCategory === 'all' ? '#FFFFFF' : theme.colors.textSecondary}
            >
              All Categories
            </AppText>
          </TouchableOpacity>

          {DEFAULT_CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.pill,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.surfaceVariant,
                    borderRadius: theme.borderRadius.full,
                  },
                ]}
                onPress={() => onFilterChange({ ...filter, categoryId: cat.id })}
              >
                <AppText
                  variant="caption"
                  medium
                  color={isSelected ? '#FFFFFF' : theme.colors.textSecondary}
                >
                  {cat.name}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {hasActiveFilters && (
          <TouchableOpacity
            style={[styles.resetButton, { backgroundColor: theme.colors.errorLight }]}
            onPress={onResetFilter}
            accessibilityRole="button"
            accessibilityLabel="Reset filters"
          >
            <Ionicons name="refresh" size={16} color={theme.colors.error} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  searchInput: {
    marginBottom: 8,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sortLabel: {
    marginRight: 8,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  sortScroll: {
    alignItems: 'center',
  },
  sortChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 6,
    borderWidth: 1,
  },
  categoriesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scrollContent: {
    paddingVertical: 2,
    alignItems: 'center',
  },
  pill: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
});
