/**
 * Sliding-window limit per user, kept in memory.
 *
 * On serverless hosting each instance has its own memory, so this caps bursts
 * from one user rather than guaranteeing a global quota. The hard ceiling on
 * cost is the spend limit set on the API key; a shared store (Redis) would be
 * the next step if the limit had to be exact.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, number[]>()

  return {
    /** Records a request. Returns 0 if it is allowed, else the seconds to wait. */
    check(key: string, now: number = Date.now()): number {
      const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs)

      if (recent.length >= limit) {
        hits.set(key, recent)
        return Math.ceil((recent[0] + windowMs - now) / 1000)
      }

      recent.push(now)
      hits.set(key, recent)
      return 0
    },
  }
}
