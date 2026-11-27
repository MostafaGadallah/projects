declare module '*.css';
declare module '*.module.css';

declare module 'expo-router' {
  export const useRouter: any;
  export const useLocalSearchParams: any;
  export const useSegments: any;
  export const useFocusEffect: any;
  export const Stack: any;
  export const Redirect: any;
  export const Link: any;
  export const Tabs: any;
  export const TabList: any;
  export const TabTrigger: any;
  export const TabSlot: any;
}

declare module 'expo-router/*' {
  const content: any;
  export default content;
  export const useRouter: any;
  export const useLocalSearchParams: any;
  export const useSegments: any;
  export const useFocusEffect: any;
  export const Stack: any;
  export const Redirect: any;
  export const Link: any;
  export const NativeTabs: any;
  export const Tabs: any;
  export const TabList: any;
  export const TabTrigger: any;
  export const TabSlot: any;
  export type TabTriggerSlotProps = any;
  export type TabListProps = any;
}

declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_API_URL?: string;
  }
}
