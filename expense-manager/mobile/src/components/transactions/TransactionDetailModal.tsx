import React from 'react';
import { Modal, View, StyleSheet, TouchableWithoutFeedback, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from '../common/AppText';
import { AppButton } from '../common/AppButton';
import { Transaction } from '../../types/transaction';
import { getCategoryById } from '../../constants/categories';
import { formatCurrency } from '../../utils/currency';
import { formatDateDisplay } from '../../utils/dates';
import { Ionicons } from '@expo/vector-icons';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  visible: boolean;
  onClose: () => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  visible,
  onClose,
  onEdit,
  onDelete,
}) => {
  const { theme } = useTheme();

  if (!transaction) return null;

  const category = getCategoryById(transaction.categoryId);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.cardBorder,
                  borderRadius: theme.borderRadius.xl,
                },
              ]}
            >
              <View style={styles.headerRow}>
                <View style={[styles.iconCircle, { backgroundColor: category.color }]}>
                  <Ionicons name={category.icon} size={28} color="#FFFFFF" />
                </View>

                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close expense details"
                >
                  <Ionicons name="close" size={22} color={theme.colors.textMuted} />
                </TouchableOpacity>
              </View>

              <AppText variant="caption" style={styles.catLabel}>
                {category.name.toUpperCase()}
              </AppText>
              <AppText variant="header" style={styles.amountText}>
                {formatCurrency(transaction.amount)}
              </AppText>

              <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />

              <View style={styles.detailItem}>
                <AppText variant="caption">Date</AppText>
                <AppText variant="body" medium>
                  {formatDateDisplay(transaction.date)} ({transaction.date})
                </AppText>
              </View>

              {transaction.note ? (
                <View style={styles.detailItem}>
                  <AppText variant="caption">Note</AppText>
                  <AppText variant="body">{transaction.note}</AppText>
                </View>
              ) : null}

              <View style={styles.detailItem}>
                <AppText variant="caption">Recorded On</AppText>
                <AppText variant="caption" style={styles.timestampText}>
                  {formatDateDisplay(transaction.createdAt)}
                </AppText>
              </View>

              <View style={styles.buttonRow}>
                <AppButton
                  title="Edit"
                  variant="outline"
                  icon="create-outline"
                  onPress={() => {
                    onClose();
                    onEdit(transaction);
                  }}
                  style={styles.btn}
                  fullWidth={false}
                />
                <View style={styles.spacer} />
                <AppButton
                  title="Delete"
                  variant="danger"
                  icon="trash-outline"
                  onPress={() => {
                    onClose();
                    onDelete(transaction);
                  }}
                  style={styles.btn}
                  fullWidth={false}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    padding: 24,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: {
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  amountText: {
    fontSize: 32,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  detailItem: {
    marginBottom: 12,
  },
  timestampText: {
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  btn: {
    flex: 1,
  },
  spacer: {
    width: 12,
  },
});
