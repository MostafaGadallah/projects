import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { adminApi } from '../../api/admin';
import { SecondaryButton } from '../../components/ui/Buttons';
import { LoadingState, EmptyState, ErrorState } from '../../components/ui/Placeholders';
import { TabBar } from '../../components/ui/TabBar';

export default function AdminDriverManagementScreen() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDrivers = async () => {
    try {
      setErrorMsg('');
      const response = await adminApi.listDrivers();
      if (response.success && response.data) {
        setDrivers(response.data);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch driver list.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDrivers();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDrivers();
  };

  const handleToggleStatus = async (driverId: string, currentStatus: string) => {
    const newActive = currentStatus !== 'ACTIVE';
    try {
      setTogglingId(driverId);
      await adminApi.updateDriverStatus(driverId, { active: newActive });
      Alert.alert(
        'Driver Status Updated',
        `Driver account has been ${newActive ? 'activated' : 'deactivated'}.`
      );
      fetchDrivers();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update driver status.');
    } finally {
      setTogglingId(null);
    }
  };

  if (loading && !refreshing) {
    return <LoadingState message="Loading driver fleet..." />;
  }

  if (errorMsg) {
    return <ErrorState message={errorMsg} onRetry={fetchDrivers} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Driver Fleet Management</Text>
      </View>

      {drivers.length === 0 ? (
        <EmptyState title="No Drivers Registered" message="There are no registered driver accounts in the system." />
      ) : (
        <FlatList
          data={drivers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => {
            const profile = item.driverProfile;
            const isActive = item.status === 'ACTIVE';

            return (
              <View style={styles.driverCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.driverNameBox}>
                    <Text style={styles.driverName}>{item.name}</Text>
                    <Text style={styles.driverEmail}>{item.email}</Text>
                  </View>
                  <View style={[styles.statusBadge, isActive ? styles.badgeActive : styles.badgeInactive]}>
                    <Text style={[styles.badgeText, isActive ? styles.badgeTextActive : styles.badgeTextInactive]}>
                      {item.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.infoRowGrid}>
                  <Text style={styles.infoText}>Vehicle: <Text style={styles.valText}>{profile?.vehicleType || 'Not set'}</Text></Text>
                  <Text style={styles.infoText}>Availability: <Text style={styles.valText}>{profile?.availabilityStatus || 'OFFLINE'}</Text></Text>
                  <Text style={styles.infoText}>Active Deliveries: <Text style={styles.valText}>{profile?.activeDeliveryCount || 0}</Text></Text>
                  <Text style={styles.infoText}>Phone: <Text style={styles.valText}>{item.phone || 'N/A'}</Text></Text>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.actionButton, isActive ? styles.dangerButton : styles.safeButton]}
                    onPress={() =>
                      isActive
                        ? Alert.alert(
                            `Deactivate ${item.name}?`,
                            'They will stop receiving new assignments.',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Deactivate',
                                style: 'destructive',
                                onPress: () => handleToggleStatus(item.id, item.status),
                              },
                            ]
                          )
                        : handleToggleStatus(item.id, item.status)
                    }
                    disabled={togglingId === item.id}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.actionButtonText,
                        isActive ? styles.dangerButtonText : styles.safeButtonText,
                      ]}
                    >
                      {isActive ? 'Deactivate' : 'Activate'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
      <TabBar role="ADMIN" active="drivers" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1F2937',
  },
  listContent: {
    padding: 16,
  },
  driverCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  driverNameBox: {
    flex: 1,
  },
  driverName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1F2937',
  },
  driverEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeActive: {
    backgroundColor: '#D1FAE5',
  },
  badgeInactive: {
    backgroundColor: '#FEE2E2',
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  badgeTextActive: {
    color: '#047857',
  },
  badgeTextInactive: {
    color: '#DC2626',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  infoRowGrid: {
    gap: 4,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#4B5563',
  },
  valText: {
    fontWeight: '700',
    color: '#1F2937',
  },
  actionButton: {
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dangerButton: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  dangerButtonText: {
    color: '#B91C1C',
  },
  safeButton: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  safeButtonText: {
    color: '#1E40AF',
  },
  actionRow: {
    marginTop: 4,
  },
});
