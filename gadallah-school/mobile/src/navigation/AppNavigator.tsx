import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { Scope } from '../api/types';
import { useAuth } from '../auth/AuthContext';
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

// One tab set per scope. The scope comes from the API, so a new role with an
// existing scope lands in a working set without touching this file.
const TABS_BY_SCOPE: Record<Scope, TabDefinition[]> = {
  self: [
    { name: 'Home', title: 'Home', icon: 'home-outline', component: StudentHomeScreen },
    { name: 'Materials', title: 'Materials', icon: 'library-outline', component: ContentListScreen },
    { name: 'Classes', title: 'My class', icon: 'school-outline', component: ClassesScreen },
    { name: 'More', title: 'More', icon: 'ellipsis-horizontal', component: MoreScreen }
  ],
  children: [
    { name: 'Home', title: 'Home', icon: 'home-outline', component: ParentHomeScreen },
    { name: 'Fees', title: 'Fees', icon: 'card-outline', component: InvoicesScreen },
    { name: 'Materials', title: 'Materials', icon: 'library-outline', component: ContentListScreen },
    { name: 'More', title: 'More', icon: 'ellipsis-horizontal', component: MoreScreen }
  ],
  classes: [
    { name: 'Home', title: 'Today', icon: 'home-outline', component: TeacherHomeScreen },
    { name: 'Attendance', title: 'Attendance', icon: 'time-outline', component: AttendanceScreen },
    { name: 'Materials', title: 'Materials', icon: 'library-outline', component: ContentListScreen },
    { name: 'More', title: 'More', icon: 'ellipsis-horizontal', component: MoreScreen }
  ],
  all: [
    { name: 'Home', title: 'Overview', icon: 'home-outline', component: DashboardScreen },
    { name: 'Attendance', title: 'Sessions', icon: 'time-outline', component: SessionsScreen },
    { name: 'Fees', title: 'Fees', icon: 'card-outline', component: InvoicesScreen },
    { name: 'People', title: 'People', icon: 'people-outline', component: AdminPeopleScreen },
    { name: 'More', title: 'More', icon: 'ellipsis-horizontal', component: MoreScreen }
  ]
};

function TabsForScope() {
  const { me } = useAuth();
  const scope: Scope = me?.access.scope ?? 'self';
  const tabs = TABS_BY_SCOPE[scope] ?? TABS_BY_SCOPE.self;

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
      <Stack.Screen name="ChildDetail" component={ChildDetailScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <Stack.Screen name="InvoiceForm" component={InvoiceFormScreen} />
      <Stack.Screen name="SessionDetail" component={SessionDetailScreen} />
      <Stack.Screen name="SessionForm" component={SessionFormScreen} />
      <Stack.Screen name="UserDetail" component={UserDetailScreen} />
      <Stack.Screen name="UserForm" component={UserFormScreen} />
      <Stack.Screen name="Roles" component={RolesScreen} />
      <Stack.Screen name="RoleDetail" component={RoleDetailScreen} />
      <Stack.Screen name="Students" component={StudentRosterScreen} />
    </Stack.Navigator>
  );
}
