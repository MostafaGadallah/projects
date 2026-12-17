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
import { useRouter, useFocusEffect } from 'expo-router';
import { driverApi } from '../../api/driver';
import { DeliveryCard } from '../../components/ui/DeliveryCard';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { LoadingState, EmptyState, ErrorState } from '../../components/ui/Placeholders';
import { TabBar } from '../../components/ui/TabBar';

export default function DriverAssignmentsScreen() {
  const router = useRouter();

  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchAssignments = async () => {
    try {
      setErrorMsg('');
      const res = await driverApi.getAssignedDeliveries();
      if (res.success && res.data) {
        setDeliveries(res.data);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch driver assignments.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAssignments();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchAssignments();
  };

  const handleAccept = async (id: string) => {
    try {
      setActionId(id);
      await driverApi.acceptAssignment(id);
      Alert.alert('Accepted 🎉', 'Delivery assignment accepted!');
      fetchAssignments();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to accept assignment.');
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id: string) => {
    try {
      setActionId(id);
      await driverApi.rejectAssignment(id);
      Alert.alert('Rejected', 'Delivery assignment declined.');
      fetchAssignments();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to reject assignment.');
    } finally {
      setActionId(null);
    }
  };

  if (loading && !refreshing) {
    return <LoadingState message="Loading assigned deliveries..." />;
  }

  if (errorMsg) {
    return <ErrorState message={errorMsg} onRetry={fetchAssignments} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>All Assigned Deliveries</Text>
      </View>

      {deliveries.length === 0 ? (
        <EmptyState
          title="No Assignments Found"
          message="You currently have no assigned deliveries."
        />
      ) : (
        <FlatList
          data={deliveries}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <DeliveryCard
                delivery={item}
                onPress={() => router.push(`/driver/delivery/${item.id}`)}
              />
              {item.status === 'ASSIGNED' ? (
                <View style={styles.actionRow}>
                  <SecondaryButton
                    title="Decline"
                    onPress={() => handleReject(item.id)}
                    loading={actionId === item.id}
                    style={{ flex: 1, marginRight: 6 }}
                  />
                  <PrimaryButton
                    title="Accept Order"
                    onPress={() => handleAccept(item.id)}
                    loading={actionId === item.id}
                    style={{ flex: 1, marginLeft: 6 }}
                  />
                </View>
              ) : null}
            </View>
          )}
        />
      )}
      <TabBar role="DRIVER" active="assignments" />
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
  cardWrapper: {
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: -4,
    marginBottom: 12,
  },
});
