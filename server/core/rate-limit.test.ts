import { describe, expect, it } from 'vitest'
import { MOVE_INTERVAL_MS } from '../../src/realtime/protocol.ts'
import { BAD_FRAME_COST, CHAT_RATE, FRAME_RATE, fullBucket, MOVE_RATE, takeFromBoth, takeToken } from './rate-limit.ts'

describe('takeToken', () => {
  it('allows a burst, then refuses until time has passed', () => {
    const bucket = fullBucket(CHAT_RATE, 0)
    for (let i = 0; i < CHAT_RATE.burst; i++) expect(takeToken(bucket, CHAT_RATE, 0)).toBe(true)
    expect(takeToken(bucket, CHAT_RATE, 0)).toBe(false)
    expect(takeToken(bucket, CHAT_RATE, 1000)).toBe(false)
    expect(takeToken(bucket, CHAT_RATE, 2100)).toBe(true)
  })

  it('never saves up more than the burst', () => {
    const bucket = fullBucket(CHAT_RATE, 0)
    let allowed = 0
    for (let i = 0; i < 20; i++) if (takeToken(bucket, CHAT_RATE, 3_600_000)) allowed++
    expect(allowed).toBe(CHAT_RATE.burst)
  })

  it('is not fooled by a clock that goes backwards', () => {
    const bucket = fullBucket(CHAT_RATE, 10_000)
    for (let i = 0; i < CHAT_RATE.burst; i++) takeToken(bucket, CHAT_RATE, 10_000)
    expect(takeToken(bucket, CHAT_RATE, 5_000)).toBe(false)
  })

  it('spends several tokens at once, and nothing when there are not enough', () => {
    const rate = { burst: 10, perSecond: 1 }
    const bucket = fullBucket(rate, 0)
    expect(takeToken(bucket, rate, 0, 10)).toBe(true)
    expect(takeToken(bucket, rate, 0, 1)).toBe(false)
    expect(takeToken(bucket, rate, 5000, 10)).toBe(false)
    expect(bucket.tokens).toBe(5)
  })
})

describe('takeFromBoth', () => {
  it('charges neither bucket when either one is empty', () => {
    const rate = { burst: 2, perSecond: 1 }
    const mine = fullBucket(rate, 0)
    const shared = { tokens: 0, at: 0 }
    expect(takeFromBoth(mine, rate, shared, rate, 0)).toBe(false)
    expect(mine.tokens).toBe(2)
    expect(takeFromBoth(mine, rate, shared, rate, 1000)).toBe(true)
    expect([mine.tokens, shared.tokens]).toEqual([1, 0])
  })
})

describe('the limits on what a connection sends', () => {
  const walking = 1000 / MOVE_INTERVAL_MS

  it('let a browser walk and talk without end, after delivering a whole minute at once', () => {
    const frames = fullBucket(FRAME_RATE, 0)
    const moves = fullBucket(MOVE_RATE, 0)
    for (let i = 0; i < 60 * walking; i++) expect(takeToken(frames, FRAME_RATE, 0)).toBe(true)
    for (let second = 1; second <= 600; second++) {
      for (let i = 0; i < walking; i++) {
        expect(takeToken(frames, FRAME_RATE, second * 1000)).toBe(true)
        expect(takeToken(moves, MOVE_RATE, second * 1000)).toBe(true)
      }
      // A line of chat every two seconds and a heartbeat every twenty.
      if (second % 2 === 0) expect(takeToken(frames, FRAME_RATE, second * 1000)).toBe(true)
      if (second % 20 === 0) expect(takeToken(frames, FRAME_RATE, second * 1000)).toBe(true)
    }
  })

  it('run dry within sixty messages when they are junk', () => {
    const bucket = fullBucket(FRAME_RATE, 0)
    let sent = 0
    while (takeToken(bucket, FRAME_RATE, 0, BAD_FRAME_COST)) sent++
    expect(sent).toBeLessThanOrEqual(60)
  })
})
