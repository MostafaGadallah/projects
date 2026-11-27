import React from 'react';
import { Modal, View, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { AppButton } from './AppButton';
import { Ionicons } from '@expo/vector-icons';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDanger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDanger = false,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.cardBorder,
                  borderRadius: theme.borderRadius.lg,
                },
              ]}
            >
              <View
                style={[
                  styles.iconContainer,
                  {
                    backgroundColor: isDanger
                      ? theme.colors.errorLight
                      : theme.colors.primaryLight,
                  },
                ]}
              >
                <Ionicons
                  name={isDanger ? 'trash-outline' : 'help-circle-outline'}
                  size={32}
                  color={isDanger ? theme.colors.error : theme.colors.primary}
                />
              </View>

              <AppText variant="title" style={styles.title} align="center">
                {title}
              </AppText>
              <AppText
                variant="bodySecondary"
                style={styles.message}
                align="center"
              >
                {message}
              </AppText>

              <View style={styles.buttonRow}>
                <AppButton
                  title={cancelLabel}
                  variant="outline"
                  onPress={onCancel}
                  disabled={loading}
                  style={styles.button}
                  fullWidth={false}
                />
                <View style={styles.spacer} />
                <AppButton
                  title={confirmLabel}
                  variant={isDanger ? 'danger' : 'primary'}
                  onPress={onConfirm}
                  loading={loading}
                  style={styles.button}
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
    maxWidth: 340,
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    marginBottom: 8,
  },
  message: {
    marginBottom: 24,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
  },
  button: {
    flex: 1,
  },
  spacer: {
    width: 12,
  },
});
