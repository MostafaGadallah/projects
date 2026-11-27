import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { deliveriesApi } from '../../api/deliveries';
import { FormField } from '../../components/ui/FormField';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';

export default function CreateDeliveryScreen() {
  const router = useRouter();

  const [pickupAddress, setPickupAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [packageDesc, setPackageDesc] = useState('');
  const [packageWeight, setPackageWeight] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('15.00');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCreateDelivery = async () => {
    if (
      !pickupAddress.trim() ||
      !deliveryAddress.trim() ||
      !recipientName.trim() ||
      !recipientPhone.trim() ||
      !packageDesc.trim()
    ) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');

      const response = await deliveriesApi.createDelivery({
        pickupAddressText: pickupAddress.trim(),
        deliveryAddressText: deliveryAddress.trim(),
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        packageDescription: packageDesc.trim(),
        packageWeight: packageWeight ? parseFloat(packageWeight) : undefined,
        deliveryFee: parseFloat(deliveryFee) || 15.0,
      });

      if (response.success && response.data) {
        Alert.alert(
          'Delivery Requested 🎉',
          `Tracking Code: ${response.data.trackingNumber}`,
          [
            {
              text: 'View Details',
              onPress: () => router.replace(`/(customer)/delivery/${response.data.id}`),
            },
          ]
        );
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to create delivery request.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create Delivery Request</Text>
        <Text style={styles.subtitle}>
          Enter pickup details, recipient destination, and package summary
        </Text>

        {errorMsg ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <View style={styles.formSection}>
          <Text style={styles.sectionHeader}>📍 Pickup Location</Text>
          <FormField
            label="Pickup Address"
            placeholder="e.g. 123 Broadway St, Suite 400"
            value={pickupAddress}
            onChangeText={setPickupAddress}
            required
          />
        </View>

        <View style={styles.formSection}>
          <Text style={styles.sectionHeader}>🏁 Destination & Recipient</Text>
          <FormField
            label="Destination Address"
            placeholder="e.g. 456 Market St, Apt 2B"
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            required
          />

          <FormField
            label="Recipient Full Name"
            placeholder="e.g. Jane Smith"
            value={recipientName}
            onChangeText={setRecipientName}
            required
          />

          <FormField
            label="Recipient Phone"
            placeholder="e.g. +1 555 9876"
            keyboardType="phone-pad"
            value={recipientPhone}
            onChangeText={setRecipientPhone}
            required
          />
        </View>

        <View style={styles.formSection}>
          <Text style={styles.sectionHeader}>📦 Package Details</Text>
          <FormField
            label="Package Description"
            placeholder="e.g. Box of documents & electronics"
            value={packageDesc}
            onChangeText={setPackageDesc}
            required
          />

          <View style={styles.rowFields}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <FormField
                label="Weight (kg)"
                placeholder="e.g. 2.5"
                keyboardType="numeric"
                value={packageWeight}
                onChangeText={setPackageWeight}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <FormField
                label="Estimated Fee ($)"
                placeholder="15.00"
                keyboardType="numeric"
                value={deliveryFee}
                onChangeText={setDeliveryFee}
              />
            </View>
          </View>
        </View>

        <View style={styles.buttonRow}>
          <SecondaryButton
            title="Cancel"
            onPress={() => router.back()}
            style={{ flex: 1, marginRight: 8 }}
          />
          <PrimaryButton
            title="Submit Order"
            onPress={handleCreateDelivery}
            loading={loading}
            style={{ flex: 1, marginLeft: 8 }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
  formSection: {
    marginBottom: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  rowFields: {
    flexDirection: 'row',
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 32,
  },
});
