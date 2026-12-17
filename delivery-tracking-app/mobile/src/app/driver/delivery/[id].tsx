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
import { driverApi } from '../../../api/driver';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Timeline } from '../../../components/ui/Timeline';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/Buttons';
import { LoadingState, ErrorState } from '../../../components/ui/Placeholders';
import { withScreenErrorBoundary } from '../../../components/ui/ScreenErrorBoundary';
import { errorMessage } from '../../../lib/apiError';

function DriverDeliveryDetailsScreen() {
  const params = useLocalSearchParams() as { id?: string };
  const id = params.id;
  const router = useRouter();

  const [delivery, setDelivery] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDetails = async () => {
    if (!id) return;
    try {
      setErrorMsg('');
      const res = await driverApi.getDeliveryById(id);
      if (res.success && res.data) {
        setDelivery(res.data);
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

  const handleUpdateStatus = async (nextStatus: string, note?: string) => {
    try {
      setUpdating(true);
      await driverApi.updateStatus(id!, nextStatus, note || `Status updated to ${nextStatus}`);
      Alert.alert('Status Updated ✅', `Delivery status is now ${nextStatus.replace(/_/g, ' ')}`);
      fetchDetails();
    } catch (err: any) {
      Alert.alert('Error', errorMessage(err, 'Status transition failed.'));
    } finally {
      setUpdating(false);
    }
  };

  const handleSendLocation = async () => {
    try {
      setUpdating(true);
      // Simulating GPS location coords for driver
      const simulatedLat = 40.7128 + (Math.random() - 0.5) * 0.05;
      const simulatedLng = -74.006 + (Math.random() - 0.5) * 0.05;

      await driverApi.submitTracking(id!, {
        latitude: simulatedLat,
        longitude: simulatedLng,
        status: delivery?.status,
        note: 'Driver location checkpoint updated',
      });

      Alert.alert('GPS Location Sent 📍', `Updated Lat: ${simulatedLat.toFixed(4)}, Lng: ${simulatedLng.toFixed(4)}`);
      fetchDetails();
    } catch (err: any) {
      Alert.alert('Error', errorMessage(err, 'Failed to send location.'));
    } finally {
      setUpdating(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingState message="Loading delivery details..." />;
  }

  if (errorMsg || !delivery) {
    return <ErrorState message={errorMsg || 'Delivery not found'} onRetry={fetchDetails} />;
  }

  const currentStatus = delivery.status;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.trackingLabel}>Tracking Code</Text>
          <Text style={styles.trackingNumber}>{delivery.trackingNumber}</Text>
        </View>
        <StatusBadge status={delivery.status} size="large" />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>🎯 Driver Workflow Actions</Text>
        
        {currentStatus === 'ASSIGNED' && (
          <View style={styles.workflowRow}>
            <SecondaryButton
              title="Decline"
              onPress={() => driverApi.rejectAssignment(id!).then(() => fetchDetails())}
              style={{ flex: 1, marginRight: 6 }}
            />
            <PrimaryButton
              title="Accept Assignment"
              onPress={() => driverApi.acceptAssignment(id!).then(() => fetchDetails())}
              style={{ flex: 1, marginLeft: 6 }}
            />
          </View>
        )}

        {currentStatus === 'ASSIGNED' && (
          <PrimaryButton
            title="Mark Picked Up 📦"
            onPress={() => handleUpdateStatus('PICKED_UP', 'Driver picked up package from origin')}
            loading={updating}
            style={{ marginTop: 8 }}
          />
        )}

        {currentStatus === 'PICKED_UP' && (
          <PrimaryButton
            title="Start Transit 🚚"
            onPress={() => handleUpdateStatus('IN_TRANSIT', 'Driver started transit to destination')}
            loading={updating}
          />
        )}

        {currentStatus === 'IN_TRANSIT' && (
          <PrimaryButton
            title="Out for Delivery 🚀"
            onPress={() => handleUpdateStatus('OUT_FOR_DELIVERY', 'Out for final delivery leg')}
            loading={updating}
          />
        )}

        {currentStatus === 'OUT_FOR_DELIVERY' && (
          <PrimaryButton
            title="Mark Delivered ✅"
            onPress={() => handleUpdateStatus('DELIVERED', 'Delivered in person to recipient')}
            loading={updating}
          />
        )}

        {['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(currentStatus) && (
          <View style={{ marginTop: 10 }}>
            <SecondaryButton
              title="📍 Push Current Location Update"
              onPress={handleSendLocation}
              loading={updating}
            />
          </View>
        )}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>📍 Delivery Locations</Text>
        
        <View style={styles.addressBox}>
          <Text style={styles.addressTitle}>Pickup Location</Text>
          <Text style={styles.addressBody}>{delivery.pickupAddressText}</Text>
        </View>

        <View style={styles.addressBox}>
          <Text style={styles.addressTitle}>Destination Address</Text>
          <Text style={styles.addressBody}>{delivery.deliveryAddressText}</Text>
          <Text style={styles.recipientSub}>Recipient: {delivery.recipientName} ({delivery.recipientPhone})</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>📦 Package Summary</Text>
        <Text style={styles.infoRow}>Description: <Text style={styles.infoVal}>{delivery.packageDescription}</Text></Text>
        {delivery.customer ? (
          <Text style={styles.infoRow}>Customer: <Text style={styles.infoVal}>{delivery.customer.name} ({delivery.customer.email})</Text></Text>
        ) : null}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>📊 Delivery Status History</Text>
        <Timeline items={delivery.timeline} currentStatus={delivery.status} />
      </View>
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
    fontSize: 14,
    color: '#6B7280',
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
  workflowRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  addressBox: {
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
  },
  addressTitle: {
    fontSize: 14,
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
    fontSize: 14,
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
});

export default withScreenErrorBoundary(DriverDeliveryDetailsScreen, 'Could not load this delivery');
