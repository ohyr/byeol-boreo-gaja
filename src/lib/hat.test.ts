import { describe, expect, it } from 'vitest'
import { DEFAULT_HAT, hatOf, HATS } from './hat'

describe('hats', () => {
  it('offers distinct hats, each with a name', () => {
    expect(new Set(HATS.map((hat) => hat.id)).size).toBe(HATS.length)
    for (const hat of HATS) expect(hat.label).not.toBe('')
  })

  it('falls back to the crown of the logo', () => {
    expect(DEFAULT_HAT).toBe('crown')
    expect(hatOf('witch').id).toBe('witch')
    expect(hatOf('helmet').id).toBe(DEFAULT_HAT)
    expect(hatOf(undefined).id).toBe(DEFAULT_HAT)
    expect(hatOf(null).id).toBe(DEFAULT_HAT)
  })
})
