/**
 * In-memory login throttling.
 *
 * Ten failed attempts for the same email from the same address inside fifteen
 * minutes and the next try is refused, so a password cannot be guessed at
 * speed. Nothing external is involved: the counters live in this process, which
 * is the right size for a single-process API and is documented as such.
 */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

const failures = new Map<string, number[]>();

export function throttleKey(email: string, ip: string | undefined): string {
  return `${email.toLowerCase()}|${ip ?? 'unknown'}`;
}

function recent(key: string, now: number): number[] {
  const stamps = (failures.get(key) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (stamps.length === 0) failures.delete(key);
  else failures.set(key, stamps);
  return stamps;
}

/** Seconds the caller has to wait, or 0 when it may try now. */
export function throttleWaitSeconds(key: string, now: number = Date.now()): number {
  const stamps = recent(key, now);
  if (stamps.length < MAX_FAILURES) return 0;
  const oldest = stamps[0]!;
  return Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
}

export function recordFailure(key: string, now: number = Date.now()): void {
  const stamps = recent(key, now);
  stamps.push(now);
  failures.set(key, stamps);
}

export function clearFailures(key: string): void {
  failures.delete(key);
}

/** Used by the tests so one case cannot leak into the next. */
export function resetThrottle(): void {
  failures.clear();
}
