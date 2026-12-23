import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { Scope } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { BuildingScreen } from '../screens/admin/BuildingScreen';
import { DashboardScreen } from '../screens/admin/DashboardScreen';
import { RolesScreen } from '../screens/admin/RolesScreen';
import { RoleDetailScreen } from '../screens/admin/RoleDetailScreen';
import { SessionsScreen } from '../screens/admin/SessionsScreen';
import { SessionFormScreen } from '../screens/admin/SessionFormScreen';
import { PeopleScreen as AdminPeopleScreen } from '../screens/admin/PeopleScreen';
import { UserDetailScreen } from '../screens/admin/UserDetailScreen';
import { UserFormScreen } from '../screens/admin/UserFormScreen';
import { ChildDetailScreen } from '../screens/parent/ChildDetailScreen';
import { ParentHomeScreen } from '../screens/parent/ParentHomeScreen';
import { AttendanceScreen } from '../screens/teacher/AttendanceScreen';
import { SessionDetailScreen } from '../screens/teacher/SessionDetailScreen';
import { TeacherHomeScreen } from '../screens/teacher/TeacherHomeScreen';
import { StudentHomeScreen } from '../screens/student/StudentHomeScreen';
import { ClassesScreen } from '../screens/shared/ClassesScreen';
import { ClassDetailScreen } from '../screens/shared/ClassDetailScreen';
import { ContentDetailScreen } from '../screens/shared/ContentDetailScreen';
import { ContentFormScreen } from '../screens/shared/ContentFormScreen';
import { ContentListScreen } from '../screens/shared/ContentListScreen';
import { InvoiceDetailScreen } from '../screens/shared/InvoiceDetailScreen';
import { InvoiceFormScreen } from '../screens/shared/InvoiceFormScreen';
import { InvoicesScreen } from '../screens/shared/InvoicesScreen';
import { StudentAttendanceScreen } from '../screens/shared/StudentAttendanceScreen';
import { AttendanceHistoryScreen } from '../screens/shared/AttendanceHistoryScreen';
import { AdjustmentScreen } from '../screens/shared/AdjustmentScreen';
import { BusRosterScreen } from '../screens/admin/BusRosterScreen';
import { FeeFormScreen } from '../screens/admin/FeeFormScreen';
import { MoreScreen } from '../screens/shared/MoreScreen';
import { PeopleScreen as StudentRosterScreen } from '../screens/shared/PeopleScreen';
import { colors, font } from '../theme';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

type TabDefinition = {
  name: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  component: React.ComponentType<any>;
};

// The tab set follows the scope and the permissions the server actually
// enforces, so a role that reads the school but does not run it never lands on
// a screen that would answer 403.
function tabsFor(scope: Scope, can: (permission: string) => boolean): TabDefinition[] {
  if (scope === 'all') {
    const tabs: TabDefinition[] = [
      can('reports.read')
        ? { name: 'Home', title: 'نظرة عامة', icon: 'home-outline', component: DashboardScreen }
        : { name: 'Home', title: 'الفصول', icon: 'school-outline', component: ClassesScreen }
    ];
    // Only a role that may read teacher attendance gets the sessions tab: the
    // bus supervisor has scope `all` but not attendance.read, and the screen
    // would answer 403.
    if (can('attendance.read')) {
      tabs.push(
        can('attendance.manage')
          ? { name: 'Attendance', title: 'الحصص', icon: 'time-outline', component: SessionsScreen }
          : { name: 'Attendance', title: 'الحضور', icon: 'time-outline', component: SessionsScreen }
      );
    }
    if (can('invoices.read')) {
      tabs.push({ name: 'Fees', title: 'المصروفات', icon: 'card-outline', component: InvoicesScreen });
    }
    if (can('users.manage')) {
      tabs.push({ name: 'People', title: 'الحسابات', icon: 'people-outline', component: AdminPeopleScreen });
    }
    tabs.push({ name: 'More', title: 'المزيد', icon: 'ellipsis-horizontal', component: MoreScreen });
    return tabs;
  }

  if (scope === 'assigned') {
    return [
      { name: 'Classes', title: 'الفصول', icon: 'school-outline', component: ClassesScreen },
      { name: 'Students', title: 'الطلاب', icon: 'people-outline', component: StudentRosterScreen },
      // A floor supervisor needs the sessions of their classes, to see which
      // ones still have nobody marked and to fix a late arrival.
      { name: 'Attendance', title: 'الحصص', icon: 'time-outline', component: SessionsScreen },
      { name: 'Materials', title: 'المواد', icon: 'library-outline', component: ContentListScreen },
      { name: 'More', title: 'المزيد', icon: 'ellipsis-horizontal', component: MoreScreen }
    ];
  }

  if (scope === 'classes') {
    return [
      { name: 'Home', title: 'النهاردة', icon: 'home-outline', component: TeacherHomeScreen },
      { name: 'Attendance', title: 'الحضور', icon: 'time-outline', component: AttendanceScreen },
      { name: 'Materials', title: 'المواد', icon: 'library-outline', component: ContentListScreen },
      { name: 'More', title: 'المزيد', icon: 'ellipsis-horizontal', component: MoreScreen }
    ];
  }

  if (scope === 'children') {
    return [
      { name: 'Home', title: 'الرئيسية', icon: 'home-outline', component: ParentHomeScreen },
      { name: 'Fees', title: 'المصروفات', icon: 'card-outline', component: InvoicesScreen },
      { name: 'Materials', title: 'المواد', icon: 'library-outline', component: ContentListScreen },
      { name: 'More', title: 'المزيد', icon: 'ellipsis-horizontal', component: MoreScreen }
    ];
  }

  return [
    { name: 'Home', title: 'الرئيسية', icon: 'home-outline', component: StudentHomeScreen },
    { name: 'Materials', title: 'المواد', icon: 'library-outline', component: ContentListScreen },
    { name: 'Classes', title: 'فصلي', icon: 'school-outline', component: ClassesScreen },
    { name: 'More', title: 'المزيد', icon: 'ellipsis-horizontal', component: MoreScreen }
  ];
}

function TabsForScope() {
  const { me, can } = useAuth();
  const scope: Scope = me?.access.scope ?? 'self';
  const tabs = tabsFor(scope, can);

  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { borderTopColor: colors.border, paddingTop: 6, height: 62 },
        tabBarLabelStyle: { fontSize: font.tiny, fontWeight: '600', marginTop: 2 }
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => <Ionicons name={tab.icon} size={size} color={color} />
          }}
        />
      ))}
    </Tabs.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="Tabs" component={TabsForScope} />
      <Stack.Screen name="ContentDetail" component={ContentDetailScreen} />
      <Stack.Screen name="ContentForm" component={ContentFormScreen} />
      <Stack.Screen name="ClassDetail" component={ClassDetailScreen} />
      <Stack.Screen name="ClassMaterials" component={ContentListScreen} />
      <Stack.Screen name="ChildDetail" component={ChildDetailScreen} />
      <Stack.Screen name="ChildFees" component={InvoicesScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <Stack.Screen name="InvoiceForm" component={InvoiceFormScreen} />
      <Stack.Screen name="SessionDetail" component={SessionDetailScreen} />
      <Stack.Screen name="StudentAttendance" component={StudentAttendanceScreen} />
      <Stack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} />
      <Stack.Screen name="FeeForm" component={FeeFormScreen} />
      <Stack.Screen name="BusRoster" component={BusRosterScreen} />
      <Stack.Screen name="Adjustment" component={AdjustmentScreen} />
      <Stack.Screen name="SessionForm" component={SessionFormScreen} />
      <Stack.Screen name="UserDetail" component={UserDetailScreen} />
      <Stack.Screen name="UserForm" component={UserFormScreen} />
      <Stack.Screen name="Roles" component={RolesScreen} />
      <Stack.Screen name="RoleDetail" component={RoleDetailScreen} />
      <Stack.Screen name="Students" component={StudentRosterScreen} />
      <Stack.Screen name="Building" component={BuildingScreen} />
    </Stack.Navigator>
  );
}
