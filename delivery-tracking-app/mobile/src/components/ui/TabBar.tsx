import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type TabRole = 'CUSTOMER' | 'DRIVER' | 'ADMIN';

interface Tab {
  key: string;
  label: string;
  path: string;
}

const TABS: Record<TabRole, Tab[]> = {
  CUSTOMER: [
    { key: 'home', label: 'Home', path: '/customer' },
    { key: 'deliveries', label: 'Deliveries', path: '/customer/deliveries' },
    { key: 'track', label: 'Track', path: '/customer/tracking' },
    { key: 'profile', label: 'Profile', path: '/customer/profile' },
  ],
  DRIVER: [
    { key: 'home', label: 'Jobs', path: '/driver' },
    { key: 'assignments', label: 'Assignments', path: '/driver/assignments' },
    { key: 'profile', label: 'Profile', path: '/driver/profile' },
  ],
  ADMIN: [
    { key: 'home', label: 'Overview', path: '/admin' },
    { key: 'deliveries', label: 'Orders', path: '/admin/deliveries' },
    { key: 'drivers', label: 'Fleet', path: '/admin/drivers' },
    { key: 'profile', label: 'Profile', path: '/admin/profile' },
  ],
};

interface TabBarProps {
  role: TabRole;
  active: string;
}

export const TabBar: React.FC<TabBarProps> = ({ role, active }) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS[role].map((tab) => {
        const isActive = tab.key === active;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.item}
            onPress={() => router.navigate(tab.path as any)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
          >
            <View style={[styles.indicator, isActive && styles.indicatorActive]} />
            <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 6,
    paddingHorizontal: 8,
  },
  item: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 6,
  },
  indicator: {
    width: 24,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  indicatorActive: {
    backgroundColor: '#2563EB',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  labelActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
});
