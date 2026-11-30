import { describe, expect, it } from 'vitest'
import { DEFAULT_SCARF, SCARF_COLORS, scarfColor } from './scarf'

describe('scarf colours', () => {
  it('offers nine distinct colours', () => {
    expect(SCARF_COLORS).toHaveLength(9)
    expect(new Set(SCARF_COLORS.map((color) => color.id)).size).toBe(9)
    expect(new Set(SCARF_COLORS.map((color) => color.hex)).size).toBe(9)
  })

  it('falls back to the logo colour before a choice is made', () => {
    expect(scarfColor(null).id).toBe(DEFAULT_SCARF)
    expect(scarfColor('blue').hex).toBe('#3e7bfa')
  })
})
