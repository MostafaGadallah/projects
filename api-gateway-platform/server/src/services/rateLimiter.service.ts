import { RateLimitResult, RateLimitStore } from '../types';

/**
 * In-memory sliding window rate limiter store.
 *
 * The window really slides: the hits inside the last `windowMs` are kept and
 * counted, so the allowance frees up one request at a time as each hit ages
 * out. A counter that resets at a fixed boundary is easier, but it lets a
 * client spend the whole allowance at the end of one window and the whole
 * allowance again at the start of the next, which is twice the limit in a
 * couple of seconds and not what the policy says.
 *
 * Cleanly decouples rate-limit storage logic from Express / Gateway logic.
 * Can be swapped with RedisRateLimitStore in production environments without changing gateway logic.
 */
export class MemoryRateLimitStore implements RateLimitStore {
  private hits: Map<string, { times: number[]; windowMs: number }> = new Map();

  async increment(key: string, windowMs: number): Promise<{ total: number; resetTimeMs: number }> {
    const now = Date.now();
    const cutoff = now - windowMs;
    const entry = this.hits.get(key);
    const recent = (entry?.times ?? []).filter((at) => at > cutoff);

    recent.push(now);
    this.hits.set(key, { times: recent, windowMs });

    // The next slot opens when the oldest hit in the window ages out.
    return { total: recent.length, resetTimeMs: recent[0] + windowMs };
  }

  async reset(key: string): Promise<void> {
    this.hits.delete(key);
  }

  /**
   * Periodic cleanup of keys with nothing left inside their window, so the map
   * does not keep every API key that ever called the gateway.
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.hits.entries()) {
      const recent = entry.times.filter((at) => at > now - entry.windowMs);
      if (recent.length === 0) {
        this.hits.delete(key);
      } else if (recent.length !== entry.times.length) {
        this.hits.set(key, { times: recent, windowMs: entry.windowMs });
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
