export const CONFIG = {
  API_URL: process.env.EXPO_PUBLIC_API_URL || 'http://192.168.100.10:5000/api',
  TIMEOUT: 15000,
  APP_NAME: 'Campus Companion',
  VERSION: '1.0.0',
} as const;

