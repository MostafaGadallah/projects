import { RateLimitResult, RateLimitStore } from '../types';

/**
 * In-memory sliding window rate limiter store.
 * Cleanly decouples rate-limit storage logic from Express / Gateway logic.
 * Can be swapped with RedisRateLimitStore in production environments without changing gateway logic.
 */
export class MemoryRateLimitStore implements RateLimitStore {
  private hits: Map<string, { count: number; expiresAt: number }> = new Map();

  async increment(key: string, windowMs: number): Promise<{ total: number; resetTimeMs: number }> {
    const now = Date.now();
    const entry = this.hits.get(key);

    if (!entry || entry.expiresAt <= now) {
      const expiresAt = now + windowMs;
      this.hits.set(key, { count: 1, expiresAt });
      return { total: 1, resetTimeMs: expiresAt };
    }

    entry.count += 1;
    return { total: entry.count, resetTimeMs: entry.expiresAt };
  }

  async reset(key: string): Promise<void> {
    this.hits.delete(key);
  }

  /**
   * Periodic cleanup of expired keys to prevent memory leak
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.hits.entries()) {
      if (entry.expiresAt <= now) {
        this.hits.delete(key);
      }
    }
  }
}

export class RateLimiterService {
  private store: RateLimitStore;

  constructor(store?: RateLimitStore) {
    this.store = store || new MemoryRateLimitStore();
    if (this.store instanceof MemoryRateLimitStore) {
      setInterval(() => {
        (this.store as MemoryRateLimitStore).cleanup();
      }, 60000).unref(); // Run cleanup every 60s without blocking process exit
    }
  }

  async checkRateLimit(
    apiKeyId: string,
    requestsPerWindow: number,
    windowSeconds: number
  ): Promise<RateLimitResult> {
    const windowMs = windowSeconds * 1000;
    // The window is part of the key. A counter started under an hour-long window
    // kept that window after the policy was shortened, so the new setting looked
    // ignored: a client that had already spent its allowance stayed blocked for
    // the rest of the old window. A different window is a different counter.
    const storeKey = `ratelimit:${apiKeyId}:${windowSeconds}`;

    const { total, resetTimeMs } = await this.store.increment(storeKey, windowMs);
    const allowed = total <= requestsPerWindow;
    const remaining = Math.max(0, requestsPerWindow - total);

    return {
      allowed,
      limit: requestsPerWindow,
      remaining,
      resetTimeMs,
    };
  }
}
