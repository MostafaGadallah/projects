import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from '../common/AppText';
import { CategorySummary } from '../../utils/calculations';
import { formatCurrency } from '../../utils/currency';
import { Ionicons } from '@expo/vector-icons';

interface CategoryChartProps {
  categories: CategorySummary[];
}

export const CategoryChart: React.FC<CategoryChartProps> = ({ categories }) => {
  const { theme } = useTheme();

  if (!categories || categories.length === 0) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.cardBorder,
            borderRadius: theme.borderRadius.lg,
          },
        ]}
      >
        <AppText variant="bodySecondary" align="center">
          No category spending recorded yet.
        </AppText>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.cardBorder,
          borderRadius: theme.borderRadius.lg,
        },
      ]}
    >
      <AppText variant="title" style={styles.chartTitle}>
        Category Breakdown
      </AppText>

      {/* Cumulative multi-color distribution bar */}
      <View style={[styles.stackedBarBg, { backgroundColor: theme.colors.surfaceVariant }]}>
        {categories.map((cat) => (
          <View
            key={cat.categoryId}
            style={[
              styles.stackedBarSegment,
              {
                width: `${Math.max(cat.percentage, 1)}%`,
                backgroundColor: cat.color,
              },
            ]}
          />
        ))}
      </View>

      {/* Category List Items */}
      {categories.map((cat) => (
        <View key={cat.categoryId} style={styles.itemRow}>
          <View style={[styles.iconDot, { backgroundColor: cat.color }]}>
            <Ionicons name={cat.icon as any} size={14} color="#FFFFFF" />
          </View>
          <View style={styles.itemInfo}>
            <View style={styles.nameRow}>
              <AppText variant="subtitle" style={styles.catName}>
                {cat.categoryName}
              </AppText>
              <AppText variant="price" style={styles.catAmount}>
                {formatCurrency(cat.total)}
              </AppText>
            </View>
            <View style={styles.subRow}>
              <AppText variant="caption">
                {cat.count} {cat.count === 1 ? 'expense' : 'expenses'}
              </AppText>
              <AppText variant="caption" bold color={theme.colors.primaryText}>
                {cat.percentage}%
              </AppText>
            </View>

            <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceVariant }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(cat.percentage, 100)}%`,
                    backgroundColor: cat.color,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 18,
    borderWidth: 1,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  stackedBarBg: {
    height: 12,
    borderRadius: 6,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 20,
  },
  stackedBarSegment: {
    height: '100%',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  itemInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  catName: {
    fontSize: 15,
    fontWeight: '600',
  },
  catAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});
