type Bucket = { used: number; resetAt: number };
export type Limit = { max: number; windowMs: number };

/** Fixed windows in memory: the API is one process. */
class RateLimitService {
  #buckets = new Map<string, Bucket>();

  constructor() {
    setInterval(() => this.#sweep(), 5 * 60_000).unref();
  }

  /** Spends `cost` and says whether that was still allowed. */
  hit(key: string, { max, windowMs }: Limit, cost = 1) {
    const now = Date.now();
    let bucket = this.#buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { used: 0, resetAt: now + windowMs };
      this.#buckets.set(key, bucket);
    }
    const allowed = bucket.used + cost <= max;
    if (allowed) bucket.used += cost;
    return {
      allowed,
      remaining: Math.max(0, max - bucket.used),
      resetIn: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  #sweep() {
    const now = Date.now();
    for (const [key, bucket] of this.#buckets)
      if (bucket.resetAt <= now) this.#buckets.delete(key);
  }
}

export const rateLimitService = new RateLimitService();
