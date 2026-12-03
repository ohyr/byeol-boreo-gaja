import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fromShip } from '@/scenes/shared/shuttle-spot'
import {
  NPCS,
  NPC_BY_ID,
  NPC_TALK_RADIUS,
  SKY_TEXTURE,
  SHUTTLE,
  SPAWN_SCATTER,
  WITCH_HOUSE,
  WORLD_MODEL_URLS,
  WORLD_SPAWN,
  nearestNpc,
  scatteredSpawn,
} from './world-data'

const publicDir = resolve(import.meta.dirname, '../../../public')

describe('world assets', () => {
  it.each(WORLD_MODEL_URLS)('%s has been built into public/ (run `pnpm assets` if not)', (url) => {
    expect(existsSync(resolve(publicDir, `.${url}`))).toBe(true)
  })

  it('has the sky texture', () => {
    expect(existsSync(resolve(publicDir, `.${SKY_TEXTURE}`))).toBe(true)
  })
})

describe('NPCs', () => {
  it('has one per place, each with something to say', () => {
    expect(new Set(NPCS.map((npc) => npc.id)).size).toBe(NPCS.length)
    expect(Object.keys(NPC_BY_ID)).toHaveLength(5)
    for (const npc of NPCS) expect(npc.lines.length).toBeGreaterThanOrEqual(2)
  })

  it('sends every NPC to its own place', () => {
    expect(Object.fromEntries(NPCS.map((npc) => [npc.id, npc.route]))).toEqual({
      observatory: '/observatory',
      library: '/library',
      museum: '/museum',
      spaceship: '/spaceship',
      horoscope: '/horoscope',
    })
  })

  it('keeps every exclamation mark right above its NPC', () => {
    for (const npc of NPCS) {
      const dx = npc.mark.position[0] - npc.model.position[0]
      const dz = npc.mark.position[2] - npc.model.position[2]
      expect(Math.hypot(dx, dz)).toBeLessThan(5)
    }
  })
})

describe('the fortune teller\'s house', () => {
  it('has its keeper out front, beside the doorstep rather than on it', () => {
    const [x, , z] = NPC_BY_ID.horoscope.mark.position
    const [houseX, , houseZ] = WITCH_HOUSE.position
    // The door faces +x. The doorstep reaches 16 from the middle of the house and is 5 wide each way.
    expect(WITCH_HOUSE.facingDeg).toBe(90)
    expect(x - houseX).toBeGreaterThan(16)
    expect(x - houseX).toBeLessThan(25)
    expect(Math.abs(z - houseZ)).toBeGreaterThan(2)
    expect(Math.abs(z - houseZ)).toBeLessThan(8)
  })
})

describe('the shuttle', () => {
  it('points its nose away from the town, as in 2022', () => {
    // A point further down the map (-z) and toward the road (+x) is ahead of it, not beside it.
    const [right, ahead] = fromShip(SHUTTLE, SHUTTLE.position[0] + 10, SHUTTLE.position[2] - 10)
    expect(ahead).toBeGreaterThan(0)
    expect(Math.abs(right)).toBeLessThan(ahead)
  })

  it('has its pilot standing beside it, clear of the hull', () => {
    const [x, , z] = NPC_BY_ID.spaceship.mark.position
    const [right, ahead] = fromShip(SHUTTLE, x, z)
    // The fuselage is 3 m to each side; the wings reach 13 m, but only well behind the middle.
    expect(Math.abs(right)).toBeGreaterThan(8)
    expect(Math.hypot(right, ahead)).toBeLessThan(18)
  })
})

describe('nearestNpc', () => {
  it('finds the NPC the player is standing next to', () => {
    const [x, , z] = NPC_BY_ID.museum.mark.position
    expect(nearestNpc(x + 3, z + 3)).toBe('museum')
  })

  it('is null at the spawn point and anywhere out of reach', () => {
    expect(nearestNpc(WORLD_SPAWN[0], WORLD_SPAWN[2])).toBeNull()
    const [x, , z] = NPC_BY_ID.library.mark.position
    expect(nearestNpc(x + NPC_TALK_RADIUS + 1, z)).toBeNull()
  })

  it('picks the closer of two neighbours', () => {
    // The spaceship and horoscope NPCs stand about 42 units apart on the same pavement.
    const [x, , z] = NPC_BY_ID.horoscope.mark.position
    expect(nearestNpc(x, z - 5, 60)).toBe('horoscope')
  })
})

describe('scatteredSpawn', () => {
  /** A stand-in for Math.random that hands out the given numbers in turn. */
  const sequence = (...values: number[]) => {
    let next = 0
    return () => values[next++ % values.length] ?? 0
  }
  const fromCentre = ([x, , z]: readonly number[]) => Math.hypot(x! - WORLD_SPAWN[0], z! - WORLD_SPAWN[2])

  it('stays within reach of the spawn point, at its height', () => {
    for (let i = 0; i < 200; i++) {
      const point = scatteredSpawn()
      expect(fromCentre(point)).toBeLessThanOrEqual(SPAWN_SCATTER)
      expect(point[1]).toBe(WORLD_SPAWN[1])
    }
  })

  it('reaches the edge and the centre', () => {
    expect(fromCentre(scatteredSpawn(sequence(1, 0)))).toBeCloseTo(SPAWN_SCATTER)
    expect(fromCentre(scatteredSpawn(sequence(0, 0.3)))).toBe(0)
  })

  it('spreads evenly over the area: a quarter of arrivals land in the inner half of the radius', () => {
    expect(fromCentre(scatteredSpawn(sequence(0.25, 0)))).toBeCloseTo(SPAWN_SCATTER / 2)
  })

  it('puts two arrivals in different places', () => {
    const first = scatteredSpawn(sequence(0.5, 0.1))
    const second = scatteredSpawn(sequence(0.5, 0.6))
    expect(Math.hypot(first[0] - second[0], first[2] - second[2])).toBeGreaterThan(5)
  })

  it('never starts within talking distance of an NPC', () => {
    for (let turn = 0; turn < 1; turn += 0.02) {
      const [x, , z] = scatteredSpawn(sequence(1, turn))
      expect(nearestNpc(x, z)).toBeNull()
    }
  })
})
