import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { NPCS, NPC_BY_ID, NPC_TALK_RADIUS, SKY_TEXTURE, WORLD_MODEL_URLS, WORLD_SPAWN, nearestNpc } from './world-data'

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
