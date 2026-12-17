import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { TabBar } from '../../components/ui/TabBar';

export default function DriverProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const profile = user?.driverProfile;

  return (
    <View style={styles.screen}>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() || 'D'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userRole}>DRIVER ACCOUNT</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Driver Details</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.label}>Email Address</Text>
          <Text style={styles.value}>{user?.email}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Phone Number</Text>
          <Text style={styles.value}>{user?.phone || 'Not provided'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Vehicle Type</Text>
          <Text style={styles.value}>{profile?.vehicleType || 'Not set'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Vehicle Plate</Text>
          <Text style={styles.value}>{profile?.vehiclePlate || 'Not set'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Current Availability</Text>
          <Text style={[styles.value, { color: profile?.availabilityStatus === 'AVAILABLE' ? '#10B981' : '#F59E0B' }]}>
            {profile?.availabilityStatus || 'OFFLINE'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Active Deliveries Count</Text>
          <Text style={styles.value}>{profile?.activeDeliveryCount || 0}</Text>
        </View>
      </View>

      <View style={styles.actionContainer}>
        <SecondaryButton title="Refresh Profile" onPress={refreshUser} style={{ marginBottom: 12 }} />
        <PrimaryButton title="Sign Out 🚪" onPress={logout} danger />
      </View>
    </ScrollView>
    <TabBar role="DRIVER" active="profile" />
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
    backgroundColor: '#1D4ED8',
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
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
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
    fontSize: 14,
    color: '#6B7280',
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
