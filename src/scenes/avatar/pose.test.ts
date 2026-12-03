import { describe, expect, it } from 'vitest'
import { eyeOpen, tailLift, tailSwing } from './pose'

describe('tailLift', () => {
  it('hangs almost straight down while standing', () => {
    expect(tailLift(0)).toBeGreaterThan(0)
    expect(tailLift(0)).toBeLessThan(0.3)
  })

  it('rises with the pace but never past level', () => {
    expect(tailLift(1)).toBeGreaterThan(tailLift(0) + 0.5)
    expect(tailLift(1.8)).toBeGreaterThan(tailLift(1))
    expect(tailLift(50)).toBeLessThan(Math.PI / 2)
  })

  it('treats a negative pace as standing', () => {
    expect(tailLift(-3)).toBe(tailLift(0))
  })
})

describe('tailSwing', () => {
  it('swings against the turn and stays within bounds', () => {
    expect(tailSwing(0)).toBeCloseTo(0)
    expect(tailSwing(2)).toBeLessThan(0)
    expect(tailSwing(-2)).toBeGreaterThan(0)
    expect(tailSwing(100)).toBe(-0.7)
    expect(tailSwing(-100)).toBe(0.7)
  })
})

describe('eyeOpen', () => {
  it('is open most of the time and shut for a moment', () => {
    expect(eyeOpen(1)).toBe(1)
    expect(eyeOpen(0.07)).toBeCloseTo(0)
    expect(eyeOpen(4.2 + 0.07)).toBeCloseTo(0)
  })

  it('stays between shut and open, also before time zero', () => {
    for (let time = -5; time < 10; time += 0.013) {
      expect(eyeOpen(time)).toBeGreaterThanOrEqual(0)
      expect(eyeOpen(time)).toBeLessThanOrEqual(1)
    }
  })
})
