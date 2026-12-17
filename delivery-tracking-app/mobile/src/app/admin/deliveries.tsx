import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { adminApi } from '../../api/admin';
import { DeliveryCard } from '../../components/ui/DeliveryCard';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { LoadingState, EmptyState, ErrorState } from '../../components/ui/Placeholders';
import { TabBar } from '../../components/ui/TabBar';

export default function AdminDeliveriesScreen() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Driver Assignment Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<any>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);

  const fetchData = async () => {
    try {
      setErrorMsg('');
      const [delRes, driverRes] = await Promise.all([
        adminApi.getAllDeliveries({ limit: 50 }),
        adminApi.listDrivers(),
      ]);

      if (delRes.success && delRes.data) {
        setDeliveries(delRes.data);
      }
      if (driverRes.success && driverRes.data) {
        setDrivers(driverRes.data);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch administrative delivery data.');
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

  const openAssignModal = (delivery: any) => {
    setSelectedDelivery(delivery);
    setSelectedDriverId(delivery.driverId || null);
    setModalVisible(true);
  };

  const handleAssignDriver = async () => {
    if (!selectedDelivery || !selectedDriverId) {
      Alert.alert('Selection Required', 'Please select a driver to assign.');
      return;
    }

    try {
      setAssigning(true);
      const isReassignment = !!selectedDelivery.driverId;

      if (isReassignment) {
        await adminApi.reassignDriver(selectedDelivery.id, { driverId: selectedDriverId });
        Alert.alert('Reassigned 🎉', 'Delivery reassigned to new driver.');
      } else {
        await adminApi.assignDriver(selectedDelivery.id, { driverId: selectedDriverId });
        Alert.alert('Assigned 🎉', 'Driver assigned to delivery.');
      }

      setModalVisible(false);
      fetchData();
    } catch (err: any) {
      Alert.alert('Assignment Error', err.response?.data?.message || 'Failed to assign driver.');
    } finally {
      setAssigning(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingState message="Loading platform deliveries..." />;
  }

  if (errorMsg) {
    return <ErrorState message={errorMsg} onRetry={fetchData} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>All Platform Deliveries</Text>
      </View>

      {deliveries.length === 0 ? (
        <EmptyState title="No Deliveries Found" message="No customer deliveries exist in the system yet." />
      ) : (
        <FlatList
          data={deliveries}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <View style={styles.itemWrapper}>
              <DeliveryCard delivery={item} onPress={() => openAssignModal(item)} />
              
              <View style={styles.assignBar}>
                <Text style={styles.driverInfoText}>
                  Driver: <Text style={styles.driverNameVal}>{item.driver?.name || 'Unassigned'}</Text>
                </Text>
                {['PENDING', 'CONFIRMED', 'ASSIGNED'].includes(item.status) ? (
                  <TouchableOpacity style={styles.assignBtn} onPress={() => openAssignModal(item)}>
                    <Text style={styles.assignBtnText}>
                      {item.driverId ? 'Reassign Driver' : 'Assign Driver'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          )}
        />
      )}

      {/* Driver Picker Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Driver to Assign</Text>
            <Text style={styles.modalSub}>
              Order #{selectedDelivery?.trackingNumber} ({selectedDelivery?.status})
            </Text>

            <ScrollView style={styles.driverPickerList}>
              {drivers.length === 0 ? (
                <Text style={styles.noDriversText}>No drivers available in fleet.</Text>
              ) : (
                drivers.map((d) => {
                  const isSelected = selectedDriverId === d.id;
                  const profile = d.driverProfile;

                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[styles.driverItem, isSelected && styles.selectedDriverItem]}
                      onPress={() => setSelectedDriverId(d.id)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.driverItemName, isSelected && styles.selectedText]}>
                          👤 {d.name} ({d.status})
                        </Text>
                        <Text style={styles.driverItemSub}>
                          Vehicle: {profile?.vehicleType || 'Car'} | Active Deliveries:{' '}
                          {profile?.activeDeliveryCount || 0}
                        </Text>
                      </View>
                      {isSelected ? <Text style={styles.checkIcon}>✓</Text> : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <SecondaryButton
                title="Cancel"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1, marginRight: 6 }}
              />
              <PrimaryButton
                title="Confirm Assignment"
                onPress={handleAssignDriver}
                loading={assigning}
                style={{ flex: 1, marginLeft: 6 }}
              />
            </View>
          </View>
        </View>
      </Modal>
      <TabBar role="ADMIN" active="deliveries" />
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
  itemWrapper: {
    marginBottom: 12,
  },
  assignBar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginTop: -4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  driverInfoText: {
    fontSize: 14,
    color: '#4B5563',
  },
  driverNameVal: {
    fontWeight: '700',
    color: '#1F2937',
  },
  assignBtn: {
    backgroundColor: '#2563EB',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  assignBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1F2937',
  },
  modalSub: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  driverPickerList: {
    maxHeight: 250,
    marginBottom: 16,
  },
  noDriversText: {
    color: '#6B7280',
    textAlign: 'center',
    padding: 16,
  },
  driverItem: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedDriverItem: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  driverItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  selectedText: {
    color: '#1E40AF',
  },
  driverItemSub: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  checkIcon: {
    fontSize: 18,
    color: '#2563EB',
    fontWeight: '800',
    marginLeft: 8,
  },
  modalActions: {
    flexDirection: 'row',
  },
});
