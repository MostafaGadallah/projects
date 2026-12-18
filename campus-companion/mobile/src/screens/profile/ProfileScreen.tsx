import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/use-theme';
import { AppScreen, AppCard, AppButton, AppInput, ThemedText } from '@/components';
import { ThemeMode } from '@/constants/theme';
import { profileApi } from '@/services/api';

export function ProfileScreen() {
  const router = useRouter();
  const { logout, user, setAuthData, token } = useAuth();
  const { mode, setMode, colors, spacing, borderRadius } = useTheme();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [university, setUniversity] = useState(user?.university || '');
  const [major, setMajor] = useState(user?.major || '');
  const [yearOfStudy, setYearOfStudy] = useState(user?.yearOfStudy?.toString() || '1');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handleOpenEdit = () => {
    setName(user?.name || '');
    setUniversity(user?.university || '');
    setMajor(user?.major || '');
    setYearOfStudy(user?.yearOfStudy?.toString() || '1');
    setErrorMsg(null);
    setEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await profileApi.updateProfile({
        name: name.trim(),
        university: university.trim() || undefined,
        major: major.trim() || undefined,
        yearOfStudy: parseInt(yearOfStudy) || undefined,
      });

      if (res.success && res.data && token) {
        await setAuthData(res.data, token);
      }
      setEditModalVisible(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  const themeOptions: ThemeMode[] = ['light', 'dark', 'system'];

  return (
    <AppScreen scrollable>
      <View style={styles.header}>
        <View style={[styles.avatarContainer, { backgroundColor: colors.primaryLight }]}>
          <Ionicons name="person-outline" size={48} color={colors.primary} />
        </View>
        <ThemedText type="title" style={styles.name}>
          {user?.name || 'Student'}
        </ThemedText>
        <ThemedText type="default" themeColor="textSecondary" style={styles.email}>
          {user?.email || 'student@university.edu'}
        </ThemedText>
        <AppButton
          title="Edit Profile"
          variant="outline"
          size="sm"
          onPress={handleOpenEdit}
        />
      </View>

      <AppCard variant="outlined" style={styles.card}>
        <ThemedText type="subtitle" style={styles.cardTitle}>
          Academic Info
        </ThemedText>
        <View style={styles.infoRow}>
          <ThemedText type="small" themeColor="textSecondary">
            University:
          </ThemedText>
          <ThemedText type="smallBold">{user?.university || 'Not set'}</ThemedText>
        </View>
        <View style={styles.infoRow}>
          <ThemedText type="small" themeColor="textSecondary">
            Major:
          </ThemedText>
          <ThemedText type="smallBold">{user?.major || 'Not set'}</ThemedText>
        </View>
        <View style={styles.infoRow}>
          <ThemedText type="small" themeColor="textSecondary">
            Year of Study:
          </ThemedText>
          <ThemedText type="smallBold">
            {user?.yearOfStudy ? `Year ${user.yearOfStudy}` : 'Not set'}
          </ThemedText>
        </View>
      </AppCard>

      <AppCard variant="outlined" style={styles.card}>
        <ThemedText type="subtitle" style={styles.cardTitle}>
          Appearance
        </ThemedText>
        <View style={styles.modeToggleRow}>
          {themeOptions.map((opt) => {
            const isSelected = mode === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.modeButton,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surfaceSelected,
                    borderRadius: borderRadius.md,
                    minHeight: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: spacing.four,
                    paddingVertical: spacing.two,
                  },
                ]}
                onPress={() => setMode(opt)}
              >
                <ThemedText
                  type="smallBold"
                  style={{ color: isSelected ? '#FFFFFF' : colors.text }}
                >
                  {opt.toUpperCase()}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </View>
      </AppCard>

      <View style={styles.logoutContainer}>
        <AppButton title="Sign Out" variant="secondary" onPress={handleLogout} />
      </View>

      {/* Edit Profile Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              Update Profile
            </ThemedText>

            {errorMsg && (
              <ThemedText style={{ color: colors.error, marginBottom: 12 }}>
                {errorMsg}
              </ThemedText>
            )}

            <AppInput label="Full Name" value={name} onChangeText={setName} />
            <AppInput label="University" value={university} onChangeText={setUniversity} />
            <AppInput label="Major" value={major} onChangeText={setMajor} />
            <AppInput
              label="Year of Study"
              keyboardType="numeric"
              value={yearOfStudy}
              onChangeText={setYearOfStudy}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setEditModalVisible(false)}
              />
              <AppButton
                title="Save Changes"
                variant="primary"
                loading={isSubmitting}
                onPress={handleSaveProfile}
              />
            </View>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  name: {
    marginBottom: 2,
  },
  email: {
    marginBottom: 12,
  },
  card: {
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150,150,150,0.2)',
  },
  modeToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutContainer: {
    marginTop: 12,
    marginBottom: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
});
