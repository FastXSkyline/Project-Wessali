import { Platform } from 'react-native';

// Expo inlines EXPO_PUBLIC_* values during the native bundle build.
export const androidMapsConfigured =
  Platform.OS !== 'android' || Boolean(process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim());
