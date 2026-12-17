import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

/** One header treatment for every pushed screen: a 17/600 title and a back control. */
export const stackScreenOptions: NativeStackNavigationOptions = {
  headerStyle: { backgroundColor: '#FFFFFF' },
  headerTitleStyle: { fontSize: 17, fontWeight: '600', color: '#1F2937' },
  headerTintColor: '#2563EB',
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: '#F9FAFB' },
};
