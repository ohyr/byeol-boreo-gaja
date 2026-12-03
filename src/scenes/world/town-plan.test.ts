import { describe, expect, it } from 'vitest'
import { GANTRY, KEEP_CLEAR, LAMPS, TREES } from './town-decor'
import {
  ASPHALT,
  BLOCKS,
  heightAt,
  LOT_Y,
  LOTS,
  MARKINGS,
  OUTSIDE_Y,
  ROAD_Y,
  ROADS,
  stretchesOf,
  surfaceAt,
  TOWN,
  WALK_CORNERS,
  WALK_STRIPS,
  WALK_Y,
  type Rect,
} from './town-plan'
import { LIBRARY, MUSEUM, NPCS, OBSERVATORY, SHUTTLE, SPAWN_SCATTER, WITCH_HOUSE, WORLD_SPAWN } from './world-data'

const area = (rect: Rect) => (rect.x1 - rect.x0) * (rect.z1 - rect.z0)
const corners = (rect: Rect) => [
  [rect.x0, rect.z0],
  [rect.x1, rect.z0],
  [rect.x0, rect.z1],
  [rect.x1, rect.z1],
  [(rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2],
] as const
const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0))

describe('the ground', () => {
  it('is asphalt everywhere but in the courts, with no piece laid twice', () => {
    const town = area(TOWN)
    const courts = LOTS.reduce((sum, lot) => sum + area(lot), 0)
    expect(ASPHALT.reduce((sum, rect) => sum + area(rect), 0)).toBeCloseTo(town - courts)
    for (const [index, rect] of ASPHALT.entries()) {
      for (const other of ASPHALT.slice(index + 1)) expect(overlap(rect, other)).toBe(0)
      for (const lot of LOTS) expect(overlap(rect, lot)).toBe(0)
    }
  })

  it('has walks that overlap neither each other nor a court', () => {
    for (const [index, strip] of WALK_STRIPS.entries()) {
      for (const other of WALK_STRIPS.slice(index + 1)) expect(overlap(strip, other)).toBe(0)
      for (const lot of LOTS) expect(overlap(strip, lot)).toBe(0)
    }
  })

  it('rounds a corner of a block wherever two of its walks meet', () => {
    // Four on a closed block, two where one side is open, one where two neighbouring sides are.
    const expected = BLOCKS.reduce((sum, block) => sum + [4, 2, 1][block.open.length]!, 0)
    expect(WALK_CORNERS).toHaveLength(expected)
  })

  it('knows what is underfoot', () => {
    expect(surfaceAt(8, -150)).toBe('road')
    expect(surfaceAt(-17, -150)).toBe('walk')
    expect(surfaceAt(-60, -150)).toBe('lot')
    expect(surfaceAt(-164, 0)).toBe('walk')
    expect(surfaceAt(300, 0)).toBe('outside')
    // Right in the corner of a block the walk is rounded off, and the asphalt shows.
    expect(surfaceAt(-13, -18)).toBe('road')
    expect(surfaceAt(-17, -22)).toBe('walk')
  })

  it('has its three levels within a step of each other', () => {
    expect(heightAt(8, -150)).toBe(ROAD_Y)
    expect(heightAt(-17, -150)).toBe(WALK_Y)
    expect(heightAt(-60, -150)).toBe(LOT_Y)
    expect(heightAt(0, 200)).toBe(OUTSIDE_Y)
    expect(WALK_Y - ROAD_Y).toBeLessThan(1.3)
    expect(WALK_Y - LOT_Y).toBeLessThan(1.3)
    expect(WALK_Y - OUTSIDE_Y).toBeLessThan(1.3)
  })
})

describe('the roads', () => {
  it('are asphalt along their whole middle', () => {
    for (const road of ROADS) {
      for (let s = road.from + 1; s < road.to; s += 4) {
        expect(road.along === 'z' ? surfaceAt(road.centre, s) : surfaceAt(s, road.centre)).toBe('road')
      }
    }
  })

  it('are cut where they cross: the main road into three stretches', () => {
    const main = ROADS.find((road) => road.id === 'main')!
    expect(stretchesOf(main)).toEqual([
      { from: -369, to: -327, crossingAtFrom: false, crossingAtTo: true },
      { from: -287, to: -17, crossingAtFrom: true, crossingAtTo: true },
      { from: 2, to: 31, crossingAtFrom: true, crossingAtTo: false },
    ])
  })

  it('ends the east road at the north street, which it does not cross', () => {
    const east = ROADS.find((road) => road.id === 'east')!
    expect(stretchesOf(east)[0]).toEqual({ from: -287, to: -17, crossingAtFrom: true, crossingAtTo: true })
    const north = ROADS.find((road) => road.id === 'north')!
    expect(stretchesOf(north).map((stretch) => [stretch.from, stretch.to])).toEqual([
      [-119, -12],
      [28, 139],
      [158, 168],
    ])
  })

  it('are painted only on asphalt', () => {
    expect(MARKINGS.white.length).toBeGreaterThan(100)
    expect(MARKINGS.yellow.length).toBeGreaterThan(20)
    for (const rect of [...MARKINGS.white, ...MARKINGS.yellow]) {
      for (const [x, z] of corners(rect)) expect(surfaceAt(x, z)).toBe('road')
    }
  })

  it('leaves the crossing where people arrive unpainted', () => {
    const arrival: Rect = { x0: WORLD_SPAWN[0] - SPAWN_SCATTER, x1: WORLD_SPAWN[0] + SPAWN_SCATTER, z0: WORLD_SPAWN[2] - SPAWN_SCATTER, z1: 2 }
    for (const rect of [...MARKINGS.white, ...MARKINGS.yellow]) expect(overlap(rect, arrival)).toBe(0)
  })
})

describe('what stands on the ground', () => {
  it('has people arrive on the asphalt, clear of the kerbs', () => {
    for (let turn = 0; turn < 360; turn += 15) {
      const x = WORLD_SPAWN[0] + Math.cos((turn * Math.PI) / 180) * (SPAWN_SCATTER + 1)
      const z = WORLD_SPAWN[2] + Math.sin((turn * Math.PI) / 180) * (SPAWN_SCATTER + 1)
      expect(surfaceAt(x, z)).toBe('road')
    }
  })

  it('has every building, the ship and every NPC in a court', () => {
    const spots = [OBSERVATORY.position, MUSEUM.position, LIBRARY.position, WITCH_HOUSE.position, SHUTTLE.position, ...NPCS.map((npc) => npc.model.position)]
    for (const [x, y, z] of spots) {
      expect(surfaceAt(x, z)).toBe('lot')
      expect(y).toBe(LOT_Y)
    }
  })

  it('has its lamps on the walks, reaching out over a road', () => {
    expect(LAMPS.length).toBeGreaterThan(40)
    for (const lamp of LAMPS) {
      expect(surfaceAt(lamp.x, lamp.z)).toBe('walk')
      const facing = (lamp.facingDeg * Math.PI) / 180
      expect(surfaceAt(lamp.x + Math.sin(facing) * 5, lamp.z + Math.cos(facing) * 5)).toBe('road')
    }
  })

  it('has its trees on walks and in courts, clear of every building and NPC', () => {
    expect(TREES.length).toBeGreaterThan(30)
    for (const tree of TREES) {
      expect(['walk', 'lot']).toContain(surfaceAt(tree.x, tree.z))
      for (const zone of KEEP_CLEAR) expect(Math.hypot(tree.x - zone.x, tree.z - zone.z)).toBeGreaterThan(zone.radius)
      for (const lamp of LAMPS) expect(Math.hypot(tree.x - lamp.x, tree.z - lamp.z)).toBeGreaterThan(4)
    }
  })

  it('has the road sign over the main road, north of where people arrive, its posts on the walks', () => {
    const main = ROADS.find((road) => road.id === 'main')!
    expect(GANTRY.west).toBeLessThan(main.centre - main.width / 2)
    expect(GANTRY.east).toBeGreaterThan(main.centre + main.width / 2)
    expect(surfaceAt(GANTRY.west, GANTRY.z)).toBe('walk')
    expect(surfaceAt(GANTRY.east, GANTRY.z)).toBe('walk')
    expect(GANTRY.z).toBeLessThan(WORLD_SPAWN[2] - SPAWN_SCATTER)
  })
})
