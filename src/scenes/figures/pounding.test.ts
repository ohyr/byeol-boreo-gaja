import { describe, expect, it } from 'vitest'
import { pounding, STROKE, STROKE_LASTS } from './pounding'

describe('pounding', () => {
  it('starts down in the mortar, raises the mallet and brings it down again', () => {
    expect(pounding(0).lift).toBe(0)
    expect(pounding(STROKE.lift).lift).toBeCloseTo(1)
    expect(pounding(STROKE.lift + STROKE.fall).lift).toBeCloseTo(0)
    expect(pounding(STROKE_LASTS - 0.01).lift).toBe(0)
  })

  it('lands hard: the dough is hit the moment the mallet comes down, and less and less after', () => {
    const landed = STROKE.lift + STROKE.fall + 0.001
    expect(pounding(landed).impact).toBeGreaterThan(0.99)
    expect(pounding(landed + 0.3).impact).toBeLessThan(pounding(landed).impact)
    expect(pounding(STROKE.lift / 2).impact).toBe(0)
  })

  it('repeats every stroke', () => {
    expect(pounding(0.5 + STROKE_LASTS * 3).lift).toBeCloseTo(pounding(0.5).lift)
  })
})
