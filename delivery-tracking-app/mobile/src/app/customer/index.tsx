import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { deliveriesApi } from '../../api/deliveries';
import { StatCard } from '../../components/ui/StatCard';
import { DeliveryCard } from '../../components/ui/DeliveryCard';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { LoadingState, ErrorState } from '../../components/ui/Placeholders';
import { errorMessage } from '../../lib/apiError';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { TabBar } from '../../components/ui/TabBar';

export default function CustomerDashboard() {
  const router = useRouter();
  const { user, isOffline, retrySession } = useAuth();

  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboardData = async () => {
    try {
      setErrorMsg('');
      const response = await deliveriesApi.getCustomerDeliveries({ limit: 10 });
      if (response.success && response.data) {
        setDeliveries(response.data);
      }
    } catch (error) {
      setErrorMsg(errorMessage(error, 'Could not load your deliveries.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const activeCount = deliveries.filter((d) =>
    ['PENDING', 'CONFIRMED', 'ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(
      d.status
    )
  ).length;

  const deliveredCount = deliveries.filter((d) => d.status === 'DELIVERED').length;
  const cancelledCount = deliveries.filter((d) => d.status === 'CANCELLED').length;

  if (loading) {
    return <LoadingState message="Loading your dashboard" />;
  }

  if (errorMsg && deliveries.length === 0) {
    return (
      <View style={styles.screen}>
        <View style={styles.offlineWrapper}>
          <OfflineBanner visible={isOffline} onRetry={retrySession} />
        </View>
        <ErrorState message={errorMsg} onRetry={fetchDashboardData} />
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
          <Text style={styles.greetingText}>Welcome back</Text>
          <Text style={styles.userName} numberOfLines={2}>
            {user?.name}
          </Text>
        </View>
        <TouchableOpacity style={styles.profileBadge} onPress={() => router.push('/customer/profile')}>
          <Text style={styles.profileBadgeText}>{user?.name?.charAt(0).toUpperCase() || 'U'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <StatCard title="Active" value={activeCount} accentColor="#2563EB" />
        <StatCard title="Delivered" value={deliveredCount} accentColor="#047857" />
        <StatCard title="Cancelled" value={cancelledCount} accentColor="#B91C1C" />
      </View>

      <View style={styles.actionSection}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionButtonsRow}>
          <PrimaryButton
            title="+ New Delivery"
            onPress={() => router.push('/customer/create')}
            style={styles.actionBtn}
          />
          <SecondaryButton
            title="Track Code"
            onPress={() => router.push('/customer/tracking')}
            style={styles.actionBtn}
          />
        </View>
      </View>

      <View style={styles.recentSection}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Recent Deliveries</Text>
          <TouchableOpacity
            style={styles.seeAllLink}
            onPress={() => router.push('/customer/deliveries')}
            accessibilityRole="button"
          >
            <Text style={styles.seeAllText}>See all</Text>
          </TouchableOpacity>
        </View>

        {deliveries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}></Text>
            <Text style={styles.emptyTitle}>No Deliveries Yet</Text>
            <Text style={styles.emptySub}>Create your first delivery request now!</Text>
            <PrimaryButton
              title="Create Delivery Request"
              onPress={() => router.push('/customer/create')}
              style={{ marginTop: 12 }}
            />
          </View>
        ) : (
          deliveries.slice(0, 3).map((item) => (
            <DeliveryCard
              key={item.id}
              delivery={item}
              onPress={() => router.push(`/customer/delivery/${item.id}`)}
            />
          ))
        )}
        </View>
      </ScrollView>
      <TabBar role="CUSTOMER" active="home" />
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
    marginBottom: 20,
  },
  greetingBlock: {
    flex: 1,
    minWidth: 0,
    marginRight: 16,
  },
  greetingText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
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
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
  recentSection: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
    fontSize: 40,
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
    marginTop: 4,
    marginBottom: 12,
  },
});
