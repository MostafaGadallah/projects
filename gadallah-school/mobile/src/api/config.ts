// Expo replaces EXPO_PUBLIC_* values at build time, so this must be a static
// reference rather than a dynamic lookup.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api').replace(/\/$/, '');
