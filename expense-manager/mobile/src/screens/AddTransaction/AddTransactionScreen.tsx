import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { AppInput } from '../../components/common/AppInput';
import { AppButton } from '../../components/common/AppButton';
import { CategorySelector } from '../../components/common/CategorySelector';
import { DateSelector } from '../../components/common/DateSelector';
import { transactionSchema, TransactionSchemaInput } from '../../schemas/transaction.schema';
import { getTodayISOString } from '../../utils/dates';
import { useExpenses } from '../../context/ExpenseContext';
import { RootStackScreenProps } from '../../navigation/types';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export const AddTransactionScreen: React.FC<RootStackScreenProps<'AddTransaction'>> = ({
  navigation,
}) => {
  const { addTransaction } = useExpenses();
  const { theme } = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TransactionSchemaInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      amount: '',
      categoryId: '',
      date: getTodayISOString(),
      note: '',
    },
  });

  const onSubmit = async (data: TransactionSchemaInput) => {
    try {
      setIsSubmitting(true);
      setSubmitError(null);
      await addTransaction(data);
      navigation.goBack();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save expense.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAvoiding>
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <AppText variant="header" style={styles.headerTitle}>
          Add Expense
        </AppText>
      </View>

      {submitError && (
        <View style={[styles.errorBanner, { backgroundColor: theme.colors.errorLight }]}>
          <AppText variant="error" style={styles.bannerText}>
            {submitError}
          </AppText>
        </View>
      )}

      <Controller
        control={control}
        name="amount"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Amount ($)"
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.amount?.message}
            leftIcon="cash-outline"
            style={styles.amountInput}
          />
        )}
      />

      <Controller
        control={control}
        name="categoryId"
        render={({ field: { value } }) => (
          <CategorySelector
            selectedCategoryId={value}
            onSelectCategory={(id) => setValue('categoryId', id, { shouldValidate: true })}
            error={errors.categoryId?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="date"
        render={({ field: { value } }) => (
          <DateSelector
            value={value}
            onChange={(dateStr) => setValue('date', dateStr, { shouldValidate: true })}
            error={errors.date?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Note (Optional)"
            placeholder="What was this expense for?"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.note?.message}
            leftIcon="create-outline"
            maxLength={200}
            multiline
            numberOfLines={3}
            style={styles.noteInput}
          />
        )}
      />

      <AppButton
        title="Save Expense"
        variant="primary"
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
        style={styles.submitButton}
        icon="checkmark-circle-outline"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 24,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  bannerText: {
    fontSize: 14,
  },
  amountInput: {
    fontSize: 22,
    fontWeight: '700',
  },
  noteInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 32,
  },
});
