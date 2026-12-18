export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export const TRACKING_CODE_LENGTH = 13;

/** "DEL-2026-XXXXXX" - uppercase, dashes inserted, anything else dropped. */
export function formatTrackingCodeInput(value: string): string {
  const raw = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, TRACKING_CODE_LENGTH);
  const groups = [raw.slice(0, 3), raw.slice(3, 7), raw.slice(7, TRACKING_CODE_LENGTH)].filter(Boolean);
  return groups.join('-');
}

export function trackingCodeError(value: string): string | null {
  if (!value) return 'Enter the tracking code from your confirmation.';
  if (value.length < TRACKING_CODE_LENGTH) {
    return `That code is ${value.length} characters. Tracking codes are ${TRACKING_CODE_LENGTH}, like DEL-2026-C3BEEA.`;
  }
  return null;
}
