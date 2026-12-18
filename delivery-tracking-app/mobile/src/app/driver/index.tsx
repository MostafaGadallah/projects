import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { driverApi } from '../../api/driver';
import { adminApi } from '../../api/admin';
import { StatCard } from '../../components/ui/StatCard';
import { DeliveryCard } from '../../components/ui/DeliveryCard';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { LoadingState, ErrorState } from '../../components/ui/Placeholders';
import { errorMessage } from '../../lib/apiError';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { TabBar } from '../../components/ui/TabBar';

export default function DriverDashboard() {
  const router = useRouter();
  const { user, refreshUser, isOffline, retrySession } = useAuth();

  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const availability = user?.driverProfile?.availabilityStatus || 'OFFLINE';

  const fetchData = async () => {
    try {
      setErrorMsg('');
      const res = await driverApi.getAssignedDeliveries();
      if (res.success && res.data) {
        setDeliveries(res.data);
      }
    } catch (error) {
      setErrorMsg(errorMessage(error, 'Could not load your jobs.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleToggleAvailability = async (newStatus: 'AVAILABLE' | 'BUSY' | 'OFFLINE') => {
    if (!user) return;
    try {
      setUpdatingAvailability(true);
      await adminApi.updateDriverStatus(user.id, { availabilityStatus: newStatus });
      await refreshUser();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update availability');
    } finally {
      setUpdatingAvailability(false);
    }
  };

  const activeDeliveries = deliveries.filter((d) =>
    ['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(d.status)
  );
  const completedCount = deliveries.filter((d) => d.status === 'DELIVERED').length;

  if (loading && !refreshing) {
    return <LoadingState message="Loading your jobs" />;
  }

  if (errorMsg && deliveries.length === 0) {
    return (
      <View style={styles.screen}>
        <View style={styles.offlineWrapper}>
          <OfflineBanner visible={isOffline} onRetry={retrySession} />
        </View>
        <ErrorState message={errorMsg} onRetry={fetchData} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <OfflineBanner visible={isOffline} onRetry={retrySession} />

      <View style={styles.topHeader}>
        <View style={styles.greetingBlock}>
          <Text style={styles.roleTag}>DRIVER PORTAL</Text>
          <Text style={styles.userName} numberOfLines={2}>
            {user?.name}
          </Text>
        </View>
        <TouchableOpacity style={styles.profileBadge} onPress={() => router.push('/driver/profile')}>
          <Text style={styles.profileBadgeText}>{user?.name?.charAt(0).toUpperCase() || 'D'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.availabilityCard}>
        <Text style={styles.availTitle}>Availability Status</Text>
        <View style={styles.availChips}>
          {(['AVAILABLE', 'BUSY', 'OFFLINE'] as const).map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.chip,
                availability === status && styles.activeChip,
                status === 'AVAILABLE' && availability === status && styles.chipGreen,
                status === 'BUSY' && availability === status && styles.chipYellow,
                status === 'OFFLINE' && availability === status && styles.chipGray,
              ]}
              onPress={() => handleToggleAvailability(status)}
              disabled={updatingAvailability}
            >
              <Text
                style={[
                  styles.chipText,
                  availability === status && styles.activeChipText,
                ]}
              >
                {status}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.statsGrid}>
        <StatCard title="Active" value={activeDeliveries.length} accentColor="#2563EB" />
        <StatCard title="Completed" value={completedCount} accentColor="#047857" />
      </View>

      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Active Assigned Orders</Text>
          <TouchableOpacity
            style={styles.seeAllLink}
            onPress={() => router.push('/driver/assignments')}
            accessibilityRole="button"
          >
            <Text style={styles.seeAllText}>View all</Text>
          </TouchableOpacity>
        </View>

        {activeDeliveries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}></Text>
            <Text style={styles.emptyTitle}>No Active Deliveries</Text>
            <Text style={styles.emptySub}>Set status to AVAILABLE to receive new assignments.</Text>
          </View>
        ) : (
          activeDeliveries.map((item) => (
            <DeliveryCard
              key={item.id}
              delivery={item}
              onPress={() => router.push(`/driver/delivery/${item.id}`)}
            />
          ))
        )}
      </View>
    </ScrollView>
    <TabBar role="DRIVER" active="home" />
    </View>
  );
}

const styles = StyleSheet.create({
  offlineWrapper: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  screen: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 16,
    paddingTop: 24,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  roleTag: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '700',
    letterSpacing: 1,
  },
  greetingBlock: {
    flex: 1,
    minWidth: 0,
    marginRight: 16,
  },
  userName: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    color: '#1F2937',
  },
  profileBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },
  availabilityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  availTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 10,
  },
  availChips: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeChip: {
    borderColor: 'transparent',
  },
  chipGreen: {
    backgroundColor: '#D1FAE5',
  },
  chipYellow: {
    backgroundColor: '#FEF3C7',
  },
  chipGray: {
    backgroundColor: '#E5E7EB',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B5563',
  },
  activeChipText: {
    color: '#1F2937',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563EB',
  },
  seeAllLink: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingLeft: 12,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  emptySub: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
  },
});
