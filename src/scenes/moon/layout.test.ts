import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fromShip } from '@/scenes/shared/shuttle-spot'
import { DUST_TEXTURES, FLAG_CLOTH_IMAGE, flagSlot, MAX_FLAGS_SHOWN, MOON_MODEL_URLS, PILOT, SHIP } from './layout'

const publicDir = resolve(import.meta.dirname, '../../../public')

describe('moon assets', () => {
  it.each(MOON_MODEL_URLS)('%s has been built into public/ (run `pnpm assets` if not)', (url) => {
    expect(existsSync(resolve(publicDir, `.${url}`))).toBe(true)
  })

  it('has the picture printed on the flags', () => {
    expect(existsSync(resolve(publicDir, `.${FLAG_CLOTH_IMAGE}`))).toBe(true)
  })

  it.each(Object.values(DUST_TEXTURES))('%s, the dust of the ground, has been built into public/', (url) => {
    expect(existsSync(resolve(publicDir, `.${url}`))).toBe(true)
  })
})

describe('the ship', () => {
  it('has its pilot waiting beside it, clear of the hull', () => {
    const [right, ahead] = fromShip(SHIP, PILOT.position[0], PILOT.position[2])
    // The fuselage is 3 m to each side.
    expect(Math.abs(right)).toBeGreaterThan(6)
    expect(Math.hypot(right, ahead)).toBeLessThan(18)
  })
})

describe('flagSlot', () => {
  it('puts the newest flag at the far left of the front row', () => {
    expect(flagSlot(0)).toEqual({ x: -75, z: -37 })
  })

  it('fills a row of ten, then starts the next one further back', () => {
    expect(flagSlot(9)).toEqual({ x: 60, z: -37 })
    expect(flagSlot(10)).toEqual({ x: -75, z: -47 })
  })

  it('gives every shown flag its own spot', () => {
    const spots = new Set(Array.from({ length: MAX_FLAGS_SHOWN }, (_, index) => JSON.stringify(flagSlot(index))))
    expect(spots.size).toBe(MAX_FLAGS_SHOWN)
  })
})
