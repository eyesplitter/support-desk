import { describe, expect, it } from 'vitest'

import { createRateLimiter } from '../src/assistant/rateLimit'

describe('rate limiter', () => {
  it('allows up to the limit, then reports how long to wait', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 })

    expect(limiter.check('user-1', 0)).toBe(0)
    expect(limiter.check('user-1', 10_000)).toBe(0)
    expect(limiter.check('user-1', 20_000)).toBe(40)
  })

  it('frees a slot once the oldest request leaves the window', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 })
    limiter.check('user-1', 0)
    limiter.check('user-1', 10_000)

    expect(limiter.check('user-1', 60_001)).toBe(0)
  })

  it('counts each user separately', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 })
    limiter.check('user-1', 0)

    expect(limiter.check('user-2', 1)).toBe(0)
  })
})
