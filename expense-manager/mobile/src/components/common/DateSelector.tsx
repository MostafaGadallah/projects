import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { AppInput } from './AppInput';
import { AppButton } from './AppButton';
import { getTodayISOString, formatDateDisplay, toISODate } from '../../utils/dates';
import { Ionicons } from '@expo/vector-icons';

interface DateSelectorProps {
  value: string; // ISO date string (YYYY-MM-DD)
  onChange: (date: string) => void;
  error?: string;
}

// The third chip must never repeat the "Today"/"Yesterday" presets, so it
// always shows the calendar date it currently holds.
const formatChipLabel = (dateString: string): string => {
  if (!dateString) return 'Pick a date';
  const parsed = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00`);
  if (isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const DateSelector: React.FC<DateSelectorProps> = ({
  value,
  onChange,
  error,
}) => {
  const { theme } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [customDate, setCustomDate] = useState(value || getTodayISOString());
  const [customError, setCustomError] = useState('');

  const today = getTodayISOString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = toISODate(yesterdayDate);

  const handleSelectPreset = (dateStr: string) => {
    onChange(dateStr);
  };

  const handleSaveCustomDate = () => {
    // Validate format YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(customDate) || isNaN(Date.parse(customDate))) {
      setCustomError('Enter valid date format (YYYY-MM-DD)');
      return;
    }
    setCustomError('');
    onChange(customDate);
    setModalVisible(false);
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" style={styles.label}>
        Transaction Date
      </AppText>

      <View style={styles.presetsRow}>
        <TouchableOpacity
          style={[
            styles.presetChip,
            {
              backgroundColor: value === today ? theme.colors.primaryLight : theme.colors.inputBg,
              borderColor: value === today ? theme.colors.primary : theme.colors.inputBorder,
              borderRadius: theme.borderRadius.md,
            },
          ]}
          onPress={() => handleSelectPreset(today)}
        >
          <AppText
            variant="bodySecondary"
            medium
            color={value === today ? theme.colors.primaryText : theme.colors.textSecondary}
          >
            Today
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.presetChip,
            {
              backgroundColor: value === yesterday ? theme.colors.primaryLight : theme.colors.inputBg,
              borderColor: value === yesterday ? theme.colors.primary : theme.colors.inputBorder,
              borderRadius: theme.borderRadius.md,
            },
          ]}
          onPress={() => handleSelectPreset(yesterday)}
        >
          <AppText
            variant="bodySecondary"
            medium
            color={value === yesterday ? theme.colors.primaryText : theme.colors.textSecondary}
          >
            Yesterday
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.presetChip,
            styles.customChip,
            {
              backgroundColor:
                value !== today && value !== yesterday
                  ? theme.colors.primaryLight
                  : theme.colors.inputBg,
              borderColor:
                value !== today && value !== yesterday
                  ? theme.colors.primary
                  : theme.colors.inputBorder,
              borderRadius: theme.borderRadius.md,
            },
          ]}
          onPress={() => {
            setCustomDate(value || today);
            setModalVisible(true);
          }}
        >
          <Ionicons
            name="calendar-outline"
            size={16}
            color={
              value !== today && value !== yesterday
                ? theme.colors.primary
                : theme.colors.textSecondary
            }
            style={styles.calendarIcon}
          />
          <AppText
            variant="bodySecondary"
            medium
            color={
              value !== today && value !== yesterday
                ? theme.colors.primary
                : theme.colors.textSecondary
            }
          >
            {value ? formatChipLabel(value) : 'Pick a date'}
          </AppText>
        </TouchableOpacity>
      </View>

      {error && (
        <AppText variant="error" style={styles.errorText}>
          {error}
        </AppText>
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.modalContent,
                  {
                    backgroundColor: theme.colors.card,
                    borderColor: theme.colors.cardBorder,
                    borderRadius: theme.borderRadius.lg,
                  },
                ]}
              >
                <AppText variant="title" style={styles.modalTitle}>
                  Select Date
                </AppText>

                <AppInput
                  label="Date (YYYY-MM-DD)"
                  value={customDate}
                  onChangeText={(text) => {
                    setCustomDate(text);
                    setCustomError('');
                  }}
                  placeholder="2026-09-20"
                  error={customError}
                  leftIcon="calendar-outline"
                />

                <View style={styles.modalButtons}>
                  <AppButton
                    title="Cancel"
                    variant="outline"
                    onPress={() => setModalVisible(false)}
                    style={styles.flexOne}
                    fullWidth={false}
                  />
                  <View style={styles.spacer} />
                  <AppButton
                    title="Apply"
                    variant="primary"
                    onPress={handleSaveCustomDate}
                    style={styles.flexOne}
                    fullWidth={false}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 8,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  presetChip: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    marginHorizontal: 3,
  },
  customChip: {
    flexDirection: 'row',
    flex: 1.3,
  },
  calendarIcon: {
    marginRight: 6,
  },
  errorText: {
    marginTop: 4,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 340,
    padding: 24,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 8,
  },
  flexOne: {
    flex: 1,
  },
  spacer: {
    width: 12,
  },
});
