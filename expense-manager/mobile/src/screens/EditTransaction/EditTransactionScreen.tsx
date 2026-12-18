import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { AppInput } from '../../components/common/AppInput';
import { AppButton } from '../../components/common/AppButton';
import { CategorySelector } from '../../components/common/CategorySelector';
import { DateSelector } from '../../components/common/DateSelector';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { transactionSchema, TransactionSchemaInput } from '../../schemas/transaction.schema';
import { useExpenses } from '../../context/ExpenseContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackScreenProps } from '../../navigation/types';
import { Ionicons } from '@expo/vector-icons';
import { getGlobalCurrencySymbol } from '../../utils/currency';
import { ErrorState } from '../../components/common/ErrorState';

export const EditTransactionScreen: React.FC<RootStackScreenProps<'EditTransaction'>> = ({
  navigation,
  route,
}) => {
  const { transactionId } = route.params;
  const { transactions, updateTransaction, deleteTransaction } = useExpenses();
  const { theme } = useTheme();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const existingTx = transactions.find((t) => t.id === transactionId);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TransactionSchemaInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      amount: existingTx ? existingTx.amount.toString() : '',
      categoryId: existingTx ? existingTx.categoryId : '',
      date: existingTx ? existingTx.date : '',
      note: existingTx ? existingTx.note || '' : '',
    },
  });

  useEffect(() => {
    if (existingTx) {
      reset({
        amount: existingTx.amount.toString(),
        categoryId: existingTx.categoryId,
        date: existingTx.date,
        note: existingTx.note || '',
      });
    }
  }, [existingTx, reset]);

  if (!existingTx) {
    return (
      <ScreenContainer>
        <ErrorState
          title="Expense Not Found"
          message="The selected expense may have been deleted or does not exist."
          onRetry={() => navigation.goBack()}
        />
      </ScreenContainer>
    );
  }

  const onSubmit = async (data: TransactionSchemaInput) => {
    try {
      setIsSubmitting(true);
      setSubmitError(null);
      await updateTransaction(transactionId, data);
      navigation.goBack();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update expense.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await deleteTransaction(transactionId);
      setShowDeleteConfirm(false);
      navigation.goBack();
    } catch (err) {
      console.error('Delete transaction failed:', err);
    } finally {
      setIsDeleting(false);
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
          Edit Expense
        </AppText>
        <TouchableOpacity
          onPress={() => setShowDeleteConfirm(true)}
          style={styles.deleteIconButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Delete expense"
        >
          <Ionicons name="trash-outline" size={22} color={theme.colors.error} />
        </TouchableOpacity>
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
            label={`Amount (${getGlobalCurrencySymbol()})`}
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

      <View style={styles.buttonsContainer}>
        <AppButton
          title="Update Expense"
          variant="primary"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          style={styles.submitButton}
          icon="save-outline"
        />

        <AppButton
          title="Delete Expense"
          variant="danger"
          onPress={() => setShowDeleteConfirm(true)}
          style={styles.deleteButton}
          icon="trash-outline"
        />
      </View>

      <ConfirmDialog
        visible={showDeleteConfirm}
        title="Delete Expense?"
        message="Are you sure you want to delete this expense? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isDanger
        loading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    flex: 1,
    marginLeft: 12,
  },
  deleteIconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
  buttonsContainer: {
    marginTop: 16,
    marginBottom: 32,
  },
  submitButton: {
    marginBottom: 12,
  },
  deleteButton: {
    marginTop: 4,
  },
});
