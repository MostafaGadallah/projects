import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { trackingApi } from '../../api/tracking';
import { FormField } from '../../components/ui/FormField';
import { PrimaryButton } from '../../components/ui/Buttons';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Timeline } from '../../components/ui/Timeline';
import { TabBar } from '../../components/ui/TabBar';

export default function PublicTrackingScreen() {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingData, setTrackingData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = async () => {
    if (!trackingNumber.trim()) {
      setErrorMsg('Please enter a tracking number.');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      setTrackingData(null);

      const response = await trackingApi.getTrackingInfo(trackingNumber.trim());
      if (response.success && response.data) {
        setTrackingData(response.data);
      } else {
        setErrorMsg('No tracking information found for this code.');
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.message || err.message || 'Tracking lookup failed. Verify code and try again.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Public Delivery Tracking</Text>
        <Text style={styles.subtitle}>
          Enter any valid tracking code (e.g. DEL-2026-XXXXXX) to view live status
        </Text>

        <View style={styles.searchCard}>
          <FormField
            label="Tracking Code"
            placeholder="DEL-2026-XXXXXX"
            value={trackingNumber}
            onChangeText={setTrackingNumber}
            autoCapitalize="characters"
          />
          <PrimaryButton
            title="Track Package 🔍"
            onPress={handleSearch}
            loading={loading}
          />
        </View>

        {errorMsg ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {trackingData ? (
          <View style={styles.resultContainer}>
            <View style={styles.resultHeader}>
              <View>
                <Text style={styles.resLabel}>Tracking Code</Text>
                <Text style={styles.resCode}>{trackingData.trackingNumber}</Text>
              </View>
              <StatusBadge status={trackingData.currentStatus} size="large" />
            </View>

            <View style={styles.cardSection}>
              <Text style={styles.sectionTitle}>Summary Details</Text>
              <Text style={styles.detailRow}>Package: <Text style={styles.val}>{trackingData.packageDescription}</Text></Text>
              <Text style={styles.detailRow}>Pickup: <Text style={styles.val}>{trackingData.pickupSummary}</Text></Text>
              <Text style={styles.detailRow}>Destination: <Text style={styles.val}>{trackingData.destinationSummary}</Text></Text>
              {trackingData.assignedDriver ? (
                <Text style={styles.detailRow}>Driver: <Text style={styles.val}>{trackingData.assignedDriver.name} ({trackingData.assignedDriver.vehicleType})</Text></Text>
              ) : null}
            </View>

            {trackingData.latestLocation ? (
              <View style={styles.locationCard}>
                <Text style={styles.locationTitle}>📍 Latest GPS Location</Text>
                <Text style={styles.coordText}>
                  Lat: {trackingData.latestLocation.latitude.toFixed(4)}, Lng:{' '}
                  {trackingData.latestLocation.longitude.toFixed(4)}
                </Text>
                <Text style={styles.coordTime}>
                  Recorded: {new Date(trackingData.latestLocation.recordedAt).toLocaleString()}
                </Text>
              </View>
            ) : null}

            <View style={styles.cardSection}>
              <Text style={styles.sectionTitle}>Status Timeline</Text>
              <Timeline items={trackingData.timeline || []} currentStatus={trackingData.currentStatus} />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
    <TabBar role="CUSTOMER" active="track" />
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
  scrollContent: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },
  searchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  errorContainer: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '500',
  },
  resultContainer: {
    marginTop: 4,
  },
  resultHeader: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  resLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  resCode: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
  },
  cardSection: {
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
    marginBottom: 10,
  },
  detailRow: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 6,
  },
  val: {
    fontWeight: '700',
    color: '#1F2937',
  },
  locationCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 4,
  },
  coordText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
  },
  coordTime: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
});
