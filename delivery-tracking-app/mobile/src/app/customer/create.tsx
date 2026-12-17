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
import { PrimaryButton } from '../../components/ui/Buttons';
import { formatMoney } from '../../lib/format';
import { errorMessage } from '../../lib/apiError';

const DELIVERY_FEE = 120;

interface FieldErrors {
  pickupAddress?: string;
  deliveryAddress?: string;
  recipientName?: string;
  recipientPhone?: string;
  packageDesc?: string;
  packageWeight?: string;
}

export default function CreateDeliveryScreen() {
  const router = useRouter();

  const [pickupAddress, setPickupAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [packageDesc, setPackageDesc] = useState('');
  const [packageWeight, setPackageWeight] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const validate = () => {
    const next: FieldErrors = {};
    if (!pickupAddress.trim()) next.pickupAddress = 'Enter where the parcel is picked up.';
    if (!deliveryAddress.trim()) next.deliveryAddress = 'Enter where the parcel is going.';
    if (!recipientName.trim()) next.recipientName = "Enter the recipient's name.";
    if (recipientPhone.replace(/[^0-9]/g, '').length < 8) {
      next.recipientPhone = 'Enter a phone number with at least 8 digits.';
    }
    if (!packageDesc.trim()) next.packageDesc = 'Describe what is in the parcel.';
    if (packageWeight && Number.isNaN(Number(packageWeight))) {
      next.packageWeight = 'Enter the weight as a number, such as 2.5.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCreateDelivery = async () => {
    if (!validate()) return;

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
        deliveryFee: DELIVERY_FEE,
      });

      if (response.success && response.data) {
        Alert.alert(
          'Delivery requested',
          `Tracking code ${response.data.trackingNumber}`,
          [{ text: 'View details', onPress: () => router.replace(`/customer/delivery/${response.data.id}`) }]
        );
      }
    } catch (err: any) {
      setErrorMsg(errorMessage(err, 'Could not create the delivery request. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Text style={styles.subtitle}>Pickup, destination, and what is in the parcel.</Text>

          {errorMsg ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.formSection}>
            <Text style={styles.sectionHeader}>Pickup</Text>
            <FormField
              label="Pickup address"
              placeholder="e.g. 12 El Giza St, Dokki"
              autoComplete="street-address"
              textContentType="fullStreetAddress"
              value={pickupAddress}
              onChangeText={setPickupAddress}
              error={fieldErrors.pickupAddress}
              required
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionHeader}>Destination</Text>
            <FormField
              label="Destination address"
              placeholder="e.g. 8 Makram Ebeid, Nasr City"
              autoComplete="street-address"
              textContentType="fullStreetAddress"
              value={deliveryAddress}
              onChangeText={setDeliveryAddress}
              error={fieldErrors.deliveryAddress}
              required
            />
            <FormField
              label="Recipient name"
              placeholder="e.g. Ahmed Fathy"
              autoComplete="name"
              value={recipientName}
              onChangeText={setRecipientName}
              error={fieldErrors.recipientName}
              required
            />
            <FormField
              label="Recipient phone"
              placeholder="e.g. +20 100 000 0000"
              keyboardType="phone-pad"
              inputMode="tel"
              autoComplete="tel"
              textContentType="telephoneNumber"
              value={recipientPhone}
              onChangeText={setRecipientPhone}
              error={fieldErrors.recipientPhone}
              required
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionHeader}>Package</Text>
            <FormField
              label="What is in the parcel"
              placeholder="e.g. Box of documents"
              value={packageDesc}
              onChangeText={setPackageDesc}
              error={fieldErrors.packageDesc}
              required
            />
            <FormField
              label="Weight (kg)"
              placeholder="e.g. 2.5"
              keyboardType="decimal-pad"
              inputMode="decimal"
              value={packageWeight}
              onChangeText={setPackageWeight}
              error={fieldErrors.packageWeight}
            />

            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Delivery fee</Text>
              <Text style={styles.feeValue}>{formatMoney(DELIVERY_FEE)}</Text>
            </View>
            <Text style={styles.feeNote}>Paid on delivery. The fee is set by the service.</Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton title="Request delivery" onPress={handleCreateDelivery} loading={loading} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    padding: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 16,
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
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '600',
  },
  formSection: {
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  feeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  feeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  feeNote: {
    fontSize: 14,
    color: '#4B5563',
    marginTop: 4,
  },
  footer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
});
