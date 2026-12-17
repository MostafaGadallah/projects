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
import { adminApi } from '../../api/admin';
import { StatCard } from '../../components/ui/StatCard';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { LoadingState, ErrorState } from '../../components/ui/Placeholders';
import { errorMessage } from '../../lib/apiError';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { TabBar } from '../../components/ui/TabBar';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, isOffline, retrySession } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchStats = async () => {
    try {
      setErrorMsg('');
      const response = await adminApi.getStats();
      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (error) {
      setErrorMsg(errorMessage(error, 'Could not load platform statistics.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  if (loading && !refreshing) {
    return <LoadingState message="Loading the overview" />;
  }

  if (errorMsg && !stats) {
    return (
      <View style={styles.screen}>
        <View style={styles.offlineWrapper}>
          <OfflineBanner visible={isOffline} onRetry={retrySession} />
        </View>
        <ErrorState message={errorMsg} onRetry={fetchStats} />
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
          <Text style={styles.roleTag}>ADMINISTRATION CONTROL</Text>
          <Text style={styles.userName} numberOfLines={2}>
            {user?.name}
          </Text>
        </View>
        <TouchableOpacity style={styles.profileBadge} onPress={() => router.push('/admin/profile')}>
          <Text style={styles.profileBadgeText}>{user?.name?.charAt(0).toUpperCase() || 'A'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Platform System Statistics</Text>

      <View style={styles.statsGrid}>
        <StatCard title="Total Deliveries" value={stats?.totalDeliveries || 0} accentColor="#2563EB" />
        <StatCard title="Active Deliveries" value={stats?.activeDeliveries || 0} accentColor="#B45309" />
      </View>

      <View style={styles.statsGrid}>
        <StatCard title="Completed" value={stats?.deliveredCount || 0} accentColor="#047857" />
        <StatCard title="Active Drivers" value={stats?.totalDrivers || 0} accentColor="#6D28D9" />
      </View>

      <View style={styles.actionSection}>
        <Text style={styles.sectionTitle}>Quick Operations</Text>
        <View style={styles.actionButtonsCol}>
          <PrimaryButton
            title="Manage All Deliveries & Assign Drivers"
            onPress={() => router.push('/admin/deliveries')}
            style={{ marginBottom: 10 }}
          />
          <SecondaryButton
            title="Driver Fleet Management"
            onPress={() => router.push('/admin/drivers')}
          />
        </View>
      </View>

      <View style={styles.systemStatusCard}>
        <Text style={styles.sysTitle}>System Health</Text>
        <Text style={styles.sysSub}>REST API Services & Database Operational</Text>
      </View>
    </ScrollView>
    <TabBar role="ADMIN" active="home" />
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
  roleTag: {
    fontSize: 14,
    color: '#7C3AED',
    fontWeight: '700',
    letterSpacing: 1,
  },
  greetingBlock: {
    flex: 1,
    minWidth: 0,
    marginRight: 16,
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
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 4,
  },
  actionSection: {
    marginTop: 16,
    marginBottom: 20,
  },
  actionButtonsCol: {
    gap: 8,
  },
  systemStatusCard: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  sysTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#065F46',
  },
  sysSub: {
    fontSize: 14,
    color: '#047857',
    marginTop: 2,
  },
});
