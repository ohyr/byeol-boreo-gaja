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

/** Puts back what has come in since the bucket was last topped up. */
function refill(bucket: Bucket, rate: Rate, now: number): void {
  const elapsed = Math.max(0, now - bucket.at) / 1000
  bucket.tokens = Math.min(rate.burst, bucket.tokens + elapsed * rate.perSecond)
  bucket.at = now
}

/** Spends `cost` tokens if there are that many. The bucket is updated in place either way. */
export function takeToken(bucket: Bucket, rate: Rate, now: number, cost = 1): boolean {
  refill(bucket, rate, now)
  if (bucket.tokens < cost) return false
  bucket.tokens -= cost
  return true
}

/** Spends one token from each of two buckets, or nothing at all if either of them is empty. */
export function takeFromBoth(a: Bucket, rateA: Rate, b: Bucket, rateB: Rate, now: number): boolean {
  refill(a, rateA, now)
  refill(b, rateB, now)
  if (a.tokens < 1 || b.tokens < 1) return false
  a.tokens -= 1
  b.tokens -= 1
  return true
}

/** How long an untouched bucket takes to fill up again from empty, in milliseconds. */
export function refillTime(rate: Rate): number {
  return (rate.burst / rate.perSecond) * 1000
}

/** Chat from one connection: four lines in a row, then one every two seconds. */
export const CHAT_RATE: Rate = { burst: 4, perSecond: 0.5 }
/** Position reports passed on to the others. A walking browser sends ten a second; the rest are dropped. */
export const MOVE_RATE: Rate = { burst: 30, perSecond: 12 }
/**
 * Everything one connection sends, whatever it is: a minute of walking at once (a phone coming out
 * of a tunnel delivers its backlog in one go), then a little more than a walking browser sends. A
 * connection that goes past this is closed.
 */
export const FRAME_RATE: Rate = { burst: 600, perSecond: 12 }
/** What a message no browser would send costs against `FRAME_RATE`, so a stream of junk is cut off quickly. */
export const BAD_FRAME_COST = 10
/** What taking an old place back costs against `FRAME_RATE`: more than once a second is nobody's bad network. */
export const COMEBACK_COST = 10
/** Arrivals from one visitor (see `addressKey`), each announced to everyone: ten in a row, then one every five seconds. */
export const ARRIVAL_RATE: Rate = { burst: 10, perSecond: 0.2 }
/** Chat from one visitor, all their tabs together: eight lines in a row, then one a second. */
export const VISITOR_CHAT_RATE: Rate = { burst: 8, perSecond: 1 }
