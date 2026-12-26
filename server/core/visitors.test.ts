import { describe, expect, it } from 'vitest'
import { ARRIVAL_RATE, CHAT_RATE, fullBucket, refillTime, VISITOR_CHAT_RATE } from './rate-limit.ts'
import { VisitorLimits } from './visitors.ts'

describe('VisitorLimits', () => {
  it('lets a visitor arrive a few times in a row, then only now and then', () => {
    const limits = new VisitorLimits()
    const wait = 1000 / ARRIVAL_RATE.perSecond
    for (let i = 0; i < ARRIVAL_RATE.burst; i++) expect(limits.arrive('a', 0)).toBe(true)
    expect(limits.arrive('a', 0)).toBe(false)
    expect(limits.arrive('a', wait - 1)).toBe(false)
    expect(limits.arrive('a', wait)).toBe(true)
  })

  it('keeps each visitor to their own allowance', () => {
    const limits = new VisitorLimits()
    for (let i = 0; i < ARRIVAL_RATE.burst; i++) limits.arrive('a', 0)
    expect(limits.arrive('a', 0)).toBe(false)
    expect(limits.arrive('b', 0)).toBe(true)
  })

  it("counts chat from all of a visitor's tabs together, and charges a tab only for lines that go through", () => {
    const limits = new VisitorLimits()
    const tabs = [fullBucket(CHAT_RATE, 0), fullBucket(CHAT_RATE, 0), fullBucket(CHAT_RATE, 0)]
    let lines = 0
    for (const tab of tabs) while (limits.chat('a', tab, 0)) lines++
    expect(lines).toBe(VISITOR_CHAT_RATE.burst)
    // The third tab was refused because of the other two: its own allowance is untouched.
    expect(tabs.map((tab) => tab.tokens)).toEqual([0, 0, CHAT_RATE.burst])
  })

  it('forgets a visitor once their limits have filled up again', () => {
    const limits = new VisitorLimits()
    const memory = Math.max(refillTime(ARRIVAL_RATE), refillTime(VISITOR_CHAT_RATE))
    for (let i = 0; i < ARRIVAL_RATE.burst; i++) limits.arrive('a', 0)
    limits.arrive('b', 1)
    limits.forget(memory - 1)
    expect(limits.size).toBe(2)
    limits.forget(memory)
    expect(limits.size).toBe(1)
    // Forgetting changes nothing a visitor could notice: by then their arrivals are back anyway.
    expect(limits.arrive('a', memory)).toBe(true)
  })

  it('remembers one who keeps coming, however long ago the first time was', () => {
    const limits = new VisitorLimits()
    const memory = Math.max(refillTime(ARRIVAL_RATE), refillTime(VISITOR_CHAT_RATE))
    limits.arrive('a', 0)
    limits.arrive('a', memory - 1)
    limits.forget(memory)
    expect(limits.size).toBe(1)
  })
})
