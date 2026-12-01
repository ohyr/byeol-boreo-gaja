/** A token bucket: `burst` actions at once, then `perSecond` of them sustained. */
export interface Rate {
  burst: number
  perSecond: number
}

export interface Bucket {
  tokens: number
  /** When the bucket was last topped up, in milliseconds. */
  at: number
}

export function fullBucket(rate: Rate, now: number): Bucket {
  return { tokens: rate.burst, at: now }
}

/** Spends one token if there is one. The bucket is updated in place either way. */
export function takeToken(bucket: Bucket, rate: Rate, now: number): boolean {
  const elapsed = Math.max(0, now - bucket.at) / 1000
  bucket.tokens = Math.min(rate.burst, bucket.tokens + elapsed * rate.perSecond)
  bucket.at = now
  if (bucket.tokens < 1) return false
  bucket.tokens -= 1
  return true
}

/** Chat: four lines in a row, then one every two seconds. */
export const CHAT_RATE: Rate = { burst: 4, perSecond: 0.5 }
/** Position reports: a client sends ten a second; anything far beyond that is dropped. */
export const MOVE_RATE: Rate = { burst: 30, perSecond: 20 }
