import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { StatusBadge } from './StatusBadge';

export interface DeliveryCardData {
  id: string;
  trackingNumber: string;
  status: string;
  pickupAddressText: string;
  deliveryAddressText: string;
  recipientName: string;
  packageDescription: string;
  createdAt: string;
  deliveryFee?: number;
}

interface DeliveryCardProps {
  delivery: DeliveryCardData;
  onPress: () => void;
}

export const DeliveryCard: React.FC<DeliveryCardProps> = ({ delivery, onPress }) => {
  const formattedDate = new Date(delivery.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.header}>
        <View style={styles.trackingContainer}>
          <Text style={styles.trackingLabel}>Tracking Code</Text>
          <Text style={styles.trackingNumber}>{delivery.trackingNumber}</Text>
        </View>
        <StatusBadge status={delivery.status} size="small" />
      </View>

      <View style={styles.divider} />

      <View style={styles.addressSection}>
        <View style={styles.addressRow}>
          <View style={[styles.dot, styles.dotPickup]} />
          <View style={styles.addressContent}>
            <Text style={styles.addressLabel}>Pickup Location</Text>
            <Text style={styles.addressText} numberOfLines={1}>
              {delivery.pickupAddressText}
            </Text>
          </View>
        </View>

        <View style={styles.verticalLine} />

        <View style={styles.addressRow}>
          <View style={[styles.dot, styles.dotDestination]} />
          <View style={styles.addressContent}>
            <Text style={styles.addressLabel}>Destination ({delivery.recipientName})</Text>
            <Text style={styles.addressText} numberOfLines={1}>
              {delivery.deliveryAddressText}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.packageDesc} numberOfLines={1}>
          📦 {delivery.packageDescription}
        </Text>
        <Text style={styles.dateText}>{formattedDate}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  trackingContainer: {
    flex: 1,
  },
  trackingLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  trackingNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  addressSection: {
    marginVertical: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  dotPickup: {
    backgroundColor: '#3B82F6',
  },
  dotDestination: {
    backgroundColor: '#10B981',
  },
  verticalLine: {
    width: 2,
    height: 14,
    backgroundColor: '#E5E7EB',
    marginLeft: 4,
    marginVertical: 2,
  },
  addressContent: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  addressText: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F9FAFB',
  },
  packageDesc: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
  dateText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
});
