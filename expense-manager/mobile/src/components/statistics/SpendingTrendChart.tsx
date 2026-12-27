import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from '../common/AppText';
import { Transaction } from '../../types/transaction';
import { formatCurrency } from '../../utils/currency';
import { toISODate } from '../../utils/dates';

interface SpendingTrendChartProps {
  transactions: Transaction[];
  days?: number;
}

interface DailyBarData {
  dayLabel: string;
  dateStr: string;
  total: number;
  heightRatio: number;
}

export const SpendingTrendChart: React.FC<SpendingTrendChartProps> = ({
  transactions,
  days = 7,
}) => {
  const { theme } = useTheme();

  const dailyBars = useMemo<DailyBarData[]>(() => {
    const bars: DailyBarData[] = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const dateStr = toISODate(d);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'narrow' });

      const total = transactions
        .filter((t) => t.date === dateStr)
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

      bars.push({
        dayLabel,
        dateStr,
        total,
        heightRatio: 0,
      });
    }

    const maxTotal = Math.max(...bars.map((b) => b.total), 1);
    return bars.map((b) => ({
      ...b,
      heightRatio: b.total > 0 ? Math.max((b.total / maxTotal) * 100, 8) : 4,
    }));
  }, [transactions, days]);

  const totalPeriodSpend = dailyBars.reduce((sum, b) => sum + b.total, 0);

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
      <View style={styles.headerRow}>
        <View>
          <AppText variant="title" style={styles.title}>
            Recent Spending Trend
          </AppText>
          <AppText variant="caption">Last {days} Days</AppText>
        </View>
        <AppText variant="price" color={theme.colors.primaryText} style={styles.periodTotal}>
          {formatCurrency(totalPeriodSpend)}
        </AppText>
      </View>

      <View style={styles.chartArea}>
        {dailyBars.map((bar, idx) => (
          <View key={bar.dateStr + idx} style={styles.columnContainer}>
            {bar.total > 0 ? (
              <AppText variant="caption" style={styles.barTooltip}>
                {bar.total >= 1000 ? `${(bar.total / 1000).toFixed(1)}k` : Math.round(bar.total)}
              </AppText>
            ) : null}
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    height: `${bar.heightRatio}%`,
                    backgroundColor: bar.total > 0 ? theme.colors.primary : theme.colors.surfaceVariant,
                    borderRadius: theme.borderRadius.xs,
                  },
                ]}
              />
            </View>
            <AppText variant="caption" medium style={styles.dayLabel}>
              {bar.dayLabel}
            </AppText>
          </View>
        ))}
      </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    marginBottom: 2,
  },
  periodTotal: {
    fontSize: 18,
    fontWeight: '700',
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 140,
    paddingTop: 20,
  },
  columnContainer: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTooltip: {
    fontSize: 12,
    marginBottom: 4,
  },
  barTrack: {
    flex: 1,
    width: 14,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '100%',
    minHeight: 4,
  },
  dayLabel: {
    marginTop: 8,
    fontSize: 12,
  },
});
