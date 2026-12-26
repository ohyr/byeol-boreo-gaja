import { ARRIVAL_RATE, CHAT_RATE, fullBucket, refillTime, takeFromBoth, takeToken, VISITOR_CHAT_RATE, type Bucket } from './rate-limit.ts'

interface Visitor {
  arrivals: Bucket
  chat: Bucket
  /** Last time this visitor did anything that counts. */
  seen: number
}

/** How long a visitor is remembered after the last thing that counts: long enough for their limits to fill up again. */
const MEMORY_MS = Math.max(refillTime(ARRIVAL_RATE), refillTime(VISITOR_CHAT_RATE))

/**
 * Limits that belong to a visitor (an address, see `addressKey`) rather than to one connection:
 * how often they may come in, and how fast all their tabs together may talk. A fresh connection
 * gets fresh allowances of its own, so without these a script that reconnects in a loop would never
 * run out.
 *
 * Kept in memory only. Cloudflare unloads a room in which nobody has moved or spoken for about ten
 * seconds, and these are forgotten with it, so there they hold for as long as something is going
 * on, not around the clock. Whatever must hold regardless is kept with the connection or in storage.
 */
export class VisitorLimits {
  private readonly visitors = new Map<string, Visitor>()

  /** Spends one of the visitor's arrivals. False if they have come in too often lately. */
  arrive(address: string, now: number): boolean {
    return takeToken(this.visitor(address, now).arrivals, ARRIVAL_RATE, now)
  }

  /**
   * Spends one chat line, both from the connection's own allowance and from the visitor's. False if
   * either is used up, and then neither is charged.
   */
  chat(address: string, own: Bucket, now: number): boolean {
    return takeFromBoth(own, CHAT_RATE, this.visitor(address, now).chat, VISITOR_CHAT_RATE, now)
  }

  /** Forgets visitors whose limits have filled up again: remembering them any longer would change nothing. */
  forget(now: number): void {
    for (const [address, visitor] of this.visitors) if (now - visitor.seen >= MEMORY_MS) this.visitors.delete(address)
  }

  /** How many visitors are remembered (for tests). */
  get size(): number {
    return this.visitors.size
  }

  private visitor(address: string, now: number): Visitor {
    let visitor = this.visitors.get(address)
    if (!visitor) {
      visitor = { arrivals: fullBucket(ARRIVAL_RATE, now), chat: fullBucket(VISITOR_CHAT_RATE, now), seen: now }
      this.visitors.set(address, visitor)
    }
    visitor.seen = now
    return visitor
  }
}
