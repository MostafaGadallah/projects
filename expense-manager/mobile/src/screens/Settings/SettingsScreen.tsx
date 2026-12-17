import React, { useState } from 'react';
import { View, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useTheme } from '../../context/ThemeContext';
import { useExpenses } from '../../context/ExpenseContext';
import { TabScreenProps } from '../../navigation/types';
import { Ionicons } from '@expo/vector-icons';

const CURRENCIES = [
  { label: 'USD ($)', symbol: '$' },
  { label: 'EGP (EGP)', symbol: 'EGP' },
  { label: 'EUR (€)', symbol: '€' },
  { label: 'GBP (£)', symbol: '£' },
];

export const SettingsScreen: React.FC<TabScreenProps<'Settings'>> = () => {
  const { theme, mode, toggleTheme } = useTheme();
  const { transactions, clearAllTransactions, currencySymbol, setCurrencySymbol } = useExpenses();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const handleSelectCurrency = async (symbol: string) => {
    await setCurrencySymbol(symbol);
  };

  const handleConfirmClear = async () => {
    try {
      setIsClearing(true);
      await clearAllTransactions();
    } catch (err) {
      console.error('Failed to clear data:', err);
    } finally {
      setIsClearing(false);
      setShowClearConfirm(false);
    }
  };

  return (
    <ScreenContainer scrollable>
      <View style={styles.header}>
        <AppText variant="header" style={styles.title}>
          Settings
        </AppText>
        <AppText variant="bodySecondary">
          Customize your preferences and data
        </AppText>
      </View>

      {/* Appearance Section */}
      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          APPEARANCE
        </AppText>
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
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconBox, { backgroundColor: theme.colors.primaryLight }]}>
                <Ionicons
                  name={mode === 'dark' ? 'moon' : 'sunny'}
                  size={20}
                  color={theme.colors.primaryText}
                />
              </View>
              <View>
                <AppText variant="subtitle" style={styles.settingLabel}>
                  Dark Mode
                </AppText>
                <AppText variant="caption">
                  {mode === 'dark' ? 'Currently using dark theme' : 'Currently using light theme'}
                </AppText>
              </View>
            </View>

            <Switch
              style={styles.switch}
              value={mode === 'dark'}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle Dark Mode"
            />
          </View>
        </View>
      </View>

      {/* Currency Section */}
      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          CURRENCY & DISPLAY
        </AppText>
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
          <AppText variant="caption" style={styles.currencySub}>
            Select primary currency symbol:
          </AppText>
          <View style={styles.currencyGrid}>
            {CURRENCIES.map((c) => {
              const isSelected = currencySymbol === c.symbol;
              return (
                <TouchableOpacity
                  key={c.symbol}
                  style={[
                    styles.currencyChip,
                    {
                      backgroundColor: isSelected
                        ? theme.colors.primaryLight
                        : theme.colors.surfaceVariant,
                      borderColor: isSelected ? theme.colors.primary : 'transparent',
                      borderRadius: theme.borderRadius.md,
                    },
                  ]}
                  onPress={() => handleSelectCurrency(c.symbol)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select currency ${c.label}`}
                  accessibilityState={{ selected: isSelected }}
                >
                  <AppText
                    variant="bodySecondary"
                    bold={isSelected}
                    color={isSelected ? theme.colors.primaryText : theme.colors.text}
                  >
                    {c.label}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      {/* Data & Storage Section */}
      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          DATA & STORAGE
        </AppText>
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
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconBox, { backgroundColor: theme.colors.primaryLight }]}>
                <Ionicons name="server-outline" size={20} color={theme.colors.primaryText} />
              </View>
              <View>
                <AppText variant="subtitle" style={styles.settingLabel}>
                  Total Records
                </AppText>
                <AppText variant="caption">
                  {transactions.length} stored expense transactions
                </AppText>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => setShowClearConfirm(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Clear all expense data"
          >
            <View style={styles.settingLeft}>
              <View style={[styles.iconBox, { backgroundColor: theme.colors.errorLight }]}>
                <Ionicons name="trash-bin-outline" size={20} color={theme.colors.error} />
              </View>
              <View>
                <AppText variant="subtitle" color={theme.colors.error} style={styles.settingLabel}>
                  Clear All Data
                </AppText>
                <AppText variant="caption">
                  Permanently remove all stored expenses from device
                </AppText>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          ABOUT
        </AppText>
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
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconBox, { backgroundColor: theme.colors.primaryLight }]}>
                <Ionicons name="information-circle-outline" size={20} color={theme.colors.primaryText} />
              </View>
              <View>
                <AppText variant="subtitle" style={styles.settingLabel}>
                  Expense Manager
                </AppText>
                <AppText variant="caption">
                  Offline-First Personal Finance Manager (v1.0.0)
                </AppText>
              </View>
            </View>
          </View>
        </View>
      </View>

      <ConfirmDialog
        visible={showClearConfirm}
        title="Clear All Expense Data?"
        message="This will permanently delete all recorded expenses stored on this device. This action cannot be undone."
        confirmLabel="Clear Data"
        cancelLabel="Cancel"
        isDanger
        loading={isClearing}
        onConfirm={handleConfirmClear}
        onCancel={() => setShowClearConfirm(false)}
      />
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  card: {
    borderWidth: 1,
    padding: 16,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingVertical: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  currencySub: {
    marginBottom: 10,
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  switch: {
    width: 44,
    height: 24,
  },
  currencyChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    margin: 4,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
});
