import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { deliveriesApi } from '../../../api/deliveries';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Timeline } from '../../../components/ui/Timeline';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/Buttons';
import { LoadingState, ErrorState } from '../../../components/ui/Placeholders';
import { withScreenErrorBoundary } from '../../../components/ui/ScreenErrorBoundary';
import { formatMoney } from '../../../lib/format';
import { errorMessage } from '../../../lib/apiError';

function CustomerDeliveryDetailsScreen() {
  const params = useLocalSearchParams() as { id?: string };
  const id = params.id;
  const router = useRouter();

  const [delivery, setDelivery] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDetails = async () => {
    if (!id) return;
    try {
      setErrorMsg('');
      const response = await deliveriesApi.getDeliveryById(id);
      if (response.success && response.data) {
        setDelivery(response.data);
      }
    } catch (err: any) {
      setErrorMsg(errorMessage(err, 'Failed to load delivery details.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDetails();
    }, [id])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDetails();
  };

  const handleCancelDelivery = async () => {
    Alert.alert(
      'Cancel Delivery?',
      'Are you sure you want to cancel this delivery request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancelling(true);
              const res = await deliveriesApi.cancelDelivery(id!, 'Cancelled by customer');
              if (res.success) {
                Alert.alert('Cancelled', 'Delivery has been cancelled.');
                fetchDetails();
              }
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to cancel delivery.');
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  if (loading && !refreshing) {
    return <LoadingState message="Loading delivery details..." />;
  }

  if (errorMsg || !delivery) {
    return <ErrorState message={errorMsg || 'Delivery not found'} onRetry={fetchDetails} />;
  }

  const isCancellable = ['PENDING', 'CONFIRMED'].includes(delivery.status);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.trackingLabel}>Tracking Number</Text>
          <Text style={styles.trackingNumber}>{delivery.trackingNumber}</Text>
        </View>
        <StatusBadge status={delivery.status} size="large" />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>📍 Delivery Locations</Text>
        
        <View style={styles.addressBox}>
          <Text style={styles.addressTitle}>Pickup Address</Text>
          <Text style={styles.addressBody}>{delivery.pickupAddressText}</Text>
        </View>

        <View style={styles.addressBox}>
          <Text style={styles.addressTitle}>Destination Address</Text>
          <Text style={styles.addressBody}>{delivery.deliveryAddressText}</Text>
          <Text style={styles.recipientSub}>Recipient: {delivery.recipientName} ({delivery.recipientPhone})</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>📦 Package & Summary</Text>
        <Text style={styles.infoRow}>Description: <Text style={styles.infoVal}>{delivery.packageDescription}</Text></Text>
        {delivery.packageWeight ? (
          <Text style={styles.infoRow}>Weight: <Text style={styles.infoVal}>{delivery.packageWeight} kg</Text></Text>
        ) : null}
        <Text style={styles.infoRow}>Delivery Fee: <Text style={styles.infoVal}>{formatMoney(delivery.deliveryFee)}</Text></Text>

        {delivery.driver ? (
          <View style={styles.driverBox}>
            <Text style={styles.driverLabel}>Assigned Driver</Text>
            <Text style={styles.driverName}>👤 {delivery.driver.name} ({delivery.driver.phone || 'No phone'})</Text>
          </View>
        ) : (
          <Text style={styles.unassignedText}>⏳ Awaiting driver assignment...</Text>
        )}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>📊 Delivery Timeline</Text>
        <Timeline items={delivery.timeline} currentStatus={delivery.status} />
      </View>

      {isCancellable ? (
        <View style={styles.actionContainer}>
          <PrimaryButton
            title="Cancel Delivery Request"
            onPress={handleCancelDelivery}
            loading={cancelling}
            danger
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 16,
  },
  cardHeader: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  trackingLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  trackingNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1F2937',
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  addressBox: {
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
  },
  addressTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 2,
  },
  addressBody: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  recipientSub: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 4,
  },
  infoRow: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 6,
  },
  infoVal: {
    fontWeight: '700',
    color: '#1F2937',
  },
  driverBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
  },
  driverLabel: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  driverName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E40AF',
    marginTop: 2,
  },
  unassignedText: {
    fontSize: 13,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginTop: 6,
  },
  actionContainer: {
    marginTop: 8,
    marginBottom: 32,
  },
});

export default withScreenErrorBoundary(CustomerDeliveryDetailsScreen, 'Could not load this delivery');
