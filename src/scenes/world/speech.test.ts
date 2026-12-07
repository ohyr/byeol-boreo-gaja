import { describe, expect, it } from 'vitest'
import { bubbleDuration, bubbleLook } from './speech'

describe('bubbleDuration', () => {
  it('gives longer lines longer, up to a limit', () => {
    expect(bubbleDuration('ㅋㅋ')).toBeGreaterThan(3)
    expect(bubbleDuration('여기 천문대 앞으로 와요!')).toBeGreaterThan(bubbleDuration('ㅋㅋ'))
    expect(bubbleDuration('가'.repeat(120))).toBe(9)
  })
})

describe('bubbleLook', () => {
  it('pops up, holds and fades out', () => {
    expect(bubbleLook(0, 5)).toEqual({ opacity: 0, scale: 0.8 })
    expect(bubbleLook(2, 5)).toEqual({ opacity: 1, scale: 1 })
    expect(bubbleLook(4.7, 5).opacity).toBeCloseTo(0.5)
  })

  it('is gone before it starts and after it ends', () => {
    expect(bubbleLook(-1, 5).opacity).toBe(0)
    expect(bubbleLook(5, 5).opacity).toBe(0)
    expect(bubbleLook(60, 5).opacity).toBe(0)
  })
})
