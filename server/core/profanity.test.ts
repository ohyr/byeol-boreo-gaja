import { describe, expect, it } from 'vitest'
import { maskProfanity } from './profanity.ts'

describe('maskProfanity', () => {
  it('stars out blocked words and leaves the rest alone', () => {
    expect(maskProfanity('와 시발 예쁘다')).toBe('와 ** 예쁘다')
    expect(maskProfanity('What the FUCK')).toBe('What the ****')
    expect(maskProfanity('별이 참 많네요')).toBe('별이 참 많네요')
  })
})
