import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { deliveriesApi } from '../../api/deliveries';
import { DeliveryCard } from '../../components/ui/DeliveryCard';
import { LoadingState, EmptyState, ErrorState } from '../../components/ui/Placeholders';
import { TabBar } from '../../components/ui/TabBar';

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_TRANSIT', label: 'In Transit' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export default function MyDeliveriesScreen() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('ALL');
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDeliveries = async () => {
    try {
      setErrorMsg('');
      const statusParam = activeTab === 'ALL' ? undefined : activeTab;
      const response = await deliveriesApi.getCustomerDeliveries({ status: statusParam, limit: 50 });
      if (response.success && response.data) {
        setDeliveries(response.data);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to fetch deliveries.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDeliveries();
    }, [activeTab])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDeliveries();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Deliveries</Text>
      </View>

      <View style={styles.tabsContainer}>
        <View style={styles.tabsList}>
          {STATUS_TABS.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[styles.tab, activeTab === item.key && styles.activeTab]}
              onPress={() => setActiveTab(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: activeTab === item.key }}
            >
              <Text style={[styles.tabText, activeTab === item.key && styles.activeTabText]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading && !refreshing ? (
        <LoadingState message="Loading your deliveries..." />
      ) : errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchDeliveries} />
      ) : deliveries.length === 0 ? (
        <EmptyState
          title="No Deliveries Found"
          message={
            activeTab === 'ALL'
              ? 'You have not created any deliveries yet.'
              : `No deliveries matching status '${activeTab}'.`
          }
          actionTitle="+ Create New Delivery"
          onAction={() => router.push('/customer/create')}
        />
      ) : (
        <FlatList
          data={deliveries}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <DeliveryCard
              delivery={item}
              onPress={() => router.push(`/customer/delivery/${item.id}`)}
            />
          )}
        />
      )}
      <TabBar role="CUSTOMER" active="deliveries" />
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
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1F2937',
  },
  tabsContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  tab: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  activeTab: {
    backgroundColor: '#2563EB',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
  },
});
