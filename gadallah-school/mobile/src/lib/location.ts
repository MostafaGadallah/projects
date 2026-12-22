import * as Location from 'expo-location';

export type Position = { latitude: number; longitude: number; accuracy?: number | null };

export class LocationProblem extends Error {}

export async function currentPosition(): Promise<Position> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    throw new LocationProblem(
      'الموقع مقفول للتطبيق. افتحه من إعدادات الموبايل وجرب تاني: تسجيل الحضور بيتم من المدرسة بس.'
    );
  }

  let position: Location.LocationObject;
  try {
    position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  } catch {
    throw new LocationProblem('معرفناش نقرا موقعك. قرّب من مكان الشبكة فيه أحسن وجرب تاني.');
  }

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy
  };
}

export function distanceMeters(a: Position, b: Position) {
  const R = 6371000;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function metres(value: number) {
  if (value < 1000) return `${Math.round(value)} متر`;
  return `${(value / 1000).toFixed(1)} كم`;
}
