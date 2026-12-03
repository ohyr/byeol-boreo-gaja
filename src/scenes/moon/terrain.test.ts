import { describe, expect, it } from 'vitest'
import { PLAYER } from '@/scenes/shared/player-config'
import { flagSlot, MAX_FLAGS_SHOWN, MOON_PLAYER_SCALE, MOON_SPAWN, PILOT, RABBIT, SHIP } from './layout'
import { CRATERS, FLAG_FIELD, groundAt, LANDING, PLAIN_Y, RABBIT_SPOT, ROCKS, shadeAt, SHIP_PAD, SOLID_ROCK_SIZE, TERRAIN_HALF } from './terrain'

const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
const flags = Array.from({ length: MAX_FLAGS_SHOWN }, (_, index) => flagSlot(index))
/** Every point of a square grid over the whole ground, `step` apart. */
function* everywhere(step: number): Generator<{ x: number; z: number }> {
  for (let x = -TERRAIN_HALF; x <= TERRAIN_HALF; x += step) for (let z = -TERRAIN_HALF; z <= TERRAIN_HALF; z += step) yield { x, z }
}

describe('the ground of the moon', () => {
  it('is the same every time it is asked', () => {
    expect(groundAt(123.4, -56.7)).toBe(groundAt(123.4, -56.7))
    expect(CRATERS.length).toBeGreaterThan(20)
  })

  it('is level under the ship and its pilot', () => {
    for (let angle = 0; angle < 360; angle += 30) {
      const x = SHIP_PAD.x + Math.cos((angle * Math.PI) / 180) * SHIP_PAD.radius
      const z = SHIP_PAD.z + Math.sin((angle * Math.PI) / 180) * SHIP_PAD.radius
      expect(groundAt(x, z)).toBeCloseTo(PLAIN_Y, 6)
    }
    expect(SHIP.position[1]).toBe(PLAIN_Y)
    expect(PILOT.position[1]).toBe(PLAIN_Y)
  })

  it('is nearly level where the player lands, where the rabbit sits and under the flags', () => {
    for (const spot of [LANDING, RABBIT_SPOT, ...flags]) expect(Math.abs(groundAt(spot.x, spot.z) - PLAIN_Y)).toBeLessThan(1.5)
    // neighbouring flags stand at almost the same height
    for (const flag of flags) expect(Math.abs(groundAt(flag.x + 15, flag.z) - groundAt(flag.x, flag.z))).toBeLessThan(0.6)
  })

  it('keeps every flag inside the field that is kept clear', () => {
    for (const flag of flags) {
      expect(flag.x).toBeGreaterThan(FLAG_FIELD.x0)
      // the cloth hangs 10 units toward +x
      expect(flag.x + 10).toBeLessThan(FLAG_FIELD.x1)
      expect(flag.z).toBeGreaterThan(FLAG_FIELD.z0)
      expect(flag.z).toBeLessThan(FLAG_FIELD.z1)
    }
  })

  it('puts what stands on it at its own height', () => {
    expect(RABBIT.position[1]).toBe(groundAt(RABBIT.position[0], RABBIT.position[2]))
    expect(PILOT.position[1]).toBe(groundAt(PILOT.position[0], PILOT.position[2]))
    expect(MOON_SPAWN[1]).toBeGreaterThan(groundAt(MOON_SPAWN[0], MOON_SPAWN[2]) + 4)
  })

  it('never dips so low that walking there counts as falling off', () => {
    const fallen = MOON_SPAWN[1] - PLAYER.fallLimit * MOON_PLAYER_SCALE
    let lowest = Infinity
    let highest = -Infinity
    for (const { x, z } of everywhere(10)) {
      const height = groundAt(x, z)
      lowest = Math.min(lowest, height)
      highest = Math.max(highest, height)
    }
    expect(lowest).toBeGreaterThan(fallen + 20)
    // the ridge stays low enough to leave the Earth clear above it
    expect(highest).toBeLessThan(80)
  })

  it('rises to a ridge at its edges', () => {
    for (let angle = 0; angle < 360; angle += 20) {
      const x = Math.cos((angle * Math.PI) / 180) * (TERRAIN_HALF - 40)
      const z = Math.sin((angle * Math.PI) / 180) * (TERRAIN_HALF - 40)
      expect(groundAt(x, z)).toBeGreaterThan(PLAIN_Y + 8)
    }
  })

  it('has slopes the player can walk everywhere near the middle', () => {
    // the player slides on slopes steeper than 40 degrees
    const steepest = Math.tan((35 * Math.PI) / 180)
    for (let x = -300; x <= 300; x += 3) {
      for (let z = -300; z <= 300; z += 3) {
        const here = groundAt(x, z)
        expect(Math.abs(groundAt(x + 1, z) - here)).toBeLessThan(steepest)
        expect(Math.abs(groundAt(x, z + 1) - here)).toBeLessThan(steepest)
      }
    }
  })
})

describe('the craters', () => {
  it('leave the ship, the rabbit, the flags and the landing place alone', () => {
    for (const crater of CRATERS) {
      for (const spot of [SHIP_PAD, RABBIT_SPOT, LANDING]) expect(far(crater, spot)).toBeGreaterThan(spot.radius + crater.radius * 2)
      for (const flag of flags) expect(far(crater, flag)).toBeGreaterThan(crater.radius * 2 + 10)
    }
  })

  it('do not run into each other', () => {
    CRATERS.forEach((crater, index) => {
      for (const other of CRATERS.slice(index + 1)) expect(far(crater, other)).toBeGreaterThan(crater.radius + other.radius)
    })
  })

  it('are bowls: lower in the middle, raised at the rim', () => {
    for (const crater of CRATERS) {
      // some lie on a hillside, so the rim is taken all the way round
      const round = [0, 90, 180, 270].map((angle) => (angle * Math.PI) / 180)
      const rim = round.reduce((sum, angle) => sum + groundAt(crater.x + Math.cos(angle) * crater.radius, crater.z + Math.sin(angle) * crater.radius), 0) / 4
      expect(groundAt(crater.x, crater.z)).toBeLessThan(rim - crater.depth * 0.5)
    }
  })

  it('are a few of them close enough to walk to', () => {
    expect(CRATERS.filter((crater) => Math.hypot(crater.x, crater.z) < 150).length).toBeGreaterThanOrEqual(3)
  })
})

describe('the boulders', () => {
  it('lie on the ground, clear of everything that stands there', () => {
    expect(ROCKS.length).toBeGreaterThan(60)
    for (const rock of ROCKS) {
      expect(Math.abs(rock.x)).toBeLessThan(TERRAIN_HALF)
      expect(Math.abs(rock.z)).toBeLessThan(TERRAIN_HALF)
      for (const spot of [SHIP_PAD, RABBIT_SPOT, LANDING]) expect(far(rock, spot)).toBeGreaterThan(spot.radius + rock.size)
      for (const flag of flags) expect(far(rock, flag)).toBeGreaterThan(rock.size + 8)
      expect(far(rock, { x: PILOT.position[0], z: PILOT.position[2] })).toBeGreaterThan(20)
    }
  })

  it('come in all sizes, a few of them taller than the player', () => {
    const sizes = ROCKS.map((rock) => rock.size)
    expect(Math.min(...sizes)).toBeLessThan(2)
    expect(sizes.filter((size) => size >= SOLID_ROCK_SIZE).length).toBeGreaterThan(10)
    expect(sizes.filter((size) => size > 12).length).toBeGreaterThan(0)
  })
})

describe('the shade of the dust', () => {
  it('stays near 1, paler on a rim than on the floor of its crater', () => {
    for (const { x, z } of everywhere(35)) {
      expect(shadeAt(x, z)).toBeGreaterThan(0.6)
      expect(shadeAt(x, z)).toBeLessThan(1.4)
    }
    for (const crater of CRATERS) expect(shadeAt(crater.x + crater.radius * 1.05, crater.z)).toBeGreaterThan(shadeAt(crater.x, crater.z))
  })
})
