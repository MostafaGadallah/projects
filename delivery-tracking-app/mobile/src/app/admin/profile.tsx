import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { TabBar } from '../../components/ui/TabBar';

export default function AdminProfileScreen() {
  const { user, logout, refreshUser } = useAuth();

  return (
    <View style={styles.screen}>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() || 'A'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userRole}>SYSTEM ADMINISTRATOR</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Administrator Credentials</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.label}>Email Address</Text>
          <Text style={styles.value}>{user?.email}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Permissions Level</Text>
          <Text style={[styles.value, { color: '#7C3AED' }]}>FULL PLATFORM MANAGEMENT</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Account Status</Text>
          <Text style={[styles.value, { color: '#10B981' }]}>{user?.status || 'ACTIVE'}</Text>
        </View>
      </View>

      <View style={styles.actionContainer}>
        <SecondaryButton title="Refresh Profile" onPress={refreshUser} style={{ marginBottom: 12 }} />
        <PrimaryButton title="Sign Out 🚪" onPress={logout} danger />
      </View>
    </ScrollView>
    <TabBar role="ADMIN" active="profile" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 20,
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1F2937',
  },
  userRole: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
    marginTop: 4,
    letterSpacing: 1,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  infoRow: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 2,
  },
  actionContainer: {
    marginTop: 8,
  },
});
