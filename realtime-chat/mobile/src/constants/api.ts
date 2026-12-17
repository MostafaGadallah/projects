import { Platform } from 'react-native';

// Standard default API URLs based on environment:
// - Web: http://localhost:5112/api
// - Android Emulator: http://10.0.2.2:5000/api
// - Physical device: Replace with LAN IP (e.g., http://192.168.1.X:5000/api)
export const DEFAULT_DEV_HOST = Platform.OS === 'android' ? '192.168.100.24' : 'localhost';

// The server's .env.example sets PORT=5112, so the client default has to match it.
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || `http://${DEFAULT_DEV_HOST}:5112/api`;
