import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '../theme';

export type Option<T> = { label: string; value: T; hint?: string };

type Props<T> = {
  label?: string;
  placeholder?: string;
  options: Option<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  helper?: string;
  disabled?: boolean;
};

export function Select<T extends string | number>({
  label,
  placeholder = 'Choose',
  options,
  value,
  onChange,
  helper,
  disabled
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(() => options.find((option) => option.value === value), [options, value]);

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        onPress={disabled ? undefined : () => setOpen(true)}
        style={({ pressed }) => [styles.control, disabled && styles.disabled, pressed && !disabled && styles.pressed]}
      >
        <Text style={[styles.value, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Text style={styles.chevron}>{'v'}</Text>
      </Pressable>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>{label ?? 'Choose'}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => String(item.value)}
              style={styles.list}
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [styles.option, (pressed || active) && styles.optionActive]}
                  >
                    <View style={styles.optionText}>
                      <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{item.label}</Text>
                      {item.hint ? <Text style={styles.optionHint}>{item.hint}</Text> : null}
                    </View>
                    {active ? <Text style={styles.check}>{'ok'}</Text> : null}
                  </Pressable>
                );
              }}
              ListEmptyComponent={<Text style={styles.empty}>Nothing to choose from yet.</Text>}
            />
            <Pressable onPress={() => setOpen(false)} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  label: { fontSize: font.small, fontWeight: '600', color: colors.text, marginBottom: spacing.xs + 2 },
  control: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  pressed: { borderColor: colors.primary },
  disabled: { opacity: 0.6 },
  value: { fontSize: font.body, color: colors.text, flex: 1 },
  placeholder: { color: colors.textMuted },
  chevron: { fontSize: font.small, color: colors.textMuted, marginLeft: spacing.sm },
  helper: { fontSize: font.small, color: colors.textMuted, marginTop: spacing.xs },
  backdrop: { flex: 1, backgroundColor: 'rgba(17, 24, 39, 0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '75%'
  },
  sheetTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  list: { marginBottom: spacing.md },
  option: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  optionActive: { backgroundColor: colors.primarySoft },
  optionText: { flex: 1 },
  optionLabel: { fontSize: font.body, color: colors.text },
  optionLabelActive: { fontWeight: '700', color: colors.primaryDark },
  optionHint: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  check: { color: colors.primary, fontWeight: '700', fontSize: font.small },
  empty: { color: colors.textMuted, fontSize: font.small, paddingVertical: spacing.md },
  cancel: { alignItems: 'center', paddingVertical: spacing.md },
  cancelText: { color: colors.textMuted, fontSize: font.body }
});
