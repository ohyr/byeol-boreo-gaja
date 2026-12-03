// The plan of the town's ground, in scene units: where the roads, the raised walks and the sunken
// courts of the blocks are. `TownGround.tsx` builds the ground from it.
//
// The layout and the three heights are those of the 2022 ground model, measured from it: five
// roads round two long blocks, with the ends of four more blocks at the town's edges. North is -z
// and east is +x.

/** Height of the asphalt. */
export const ROAD_Y = -1.08
/** Height of the walks round the blocks: a kerb above the road. */
export const WALK_Y = -0.33
/**
 * Height of the courts inside the blocks, where the buildings and the NPCs stand. They lie a
 * quarter of a unit below the road, inside a walk that is one unit higher.
 */
export const LOT_Y = -1.33
/** Height of the open land round the town: a small step down from the end of a road. */
export const OUTSIDE_Y = -1.4

export interface Rect {
  x0: number
  x1: number
  z0: number
  z1: number
}

export type Side = 'north' | 'south' | 'east' | 'west'

export const TOWN: Rect = { x0: -169, x1: 168, z0: -369, z1: 31 }
/** How wide the walks are. The outer corners of a block are rounded with the same radius. */
export const WALK_WIDTH = 10

/** A block: a court inside a walk. On its `open` sides there is no walk and the court runs out to the edge of the town. */
export interface Block extends Rect {
  id: string
  open: readonly Side[]
}

export const BLOCKS: readonly Block[] = [
  { id: 'west', x0: -119, x1: -12, z0: -287, z1: -17, open: [] },
  { id: 'east', x0: 28, x1: 139, z0: -287, z1: -17, open: [] },
  { id: 'north-west', x0: -119, x1: -12, z0: -369, z1: -327, open: ['north'] },
  { id: 'north-east', x0: 28, x1: 168, z0: -369, z1: -327, open: ['north', 'east'] },
  { id: 'south-west', x0: -119, x1: -12, z0: 2, z1: 31, open: ['south'] },
  { id: 'south-east', x0: 28, x1: 139, z0: 2, z1: 31, open: ['south'] },
]

/** Walks along the edge of the town, with nothing behind them. */
export const EDGE_WALKS: readonly Rect[] = [
  { x0: -169, x1: -159, z0: -369, z1: 31 },
  { x0: 158, x1: 168, z0: -287, z1: 31 },
]

/** The court of a block: everything inside its walk. */
export function lotOf(block: Block): Rect {
  const inset = (side: Side) => (block.open.includes(side) ? 0 : WALK_WIDTH)
  return { x0: block.x0 + inset('west'), x1: block.x1 - inset('east'), z0: block.z0 + inset('north'), z1: block.z1 - inset('south') }
}

export const LOTS: readonly Rect[] = BLOCKS.map(lotOf)

const within = (rect: Rect, x: number, z: number) => x >= rect.x0 && x <= rect.x1 && z >= rect.z0 && z <= rect.z1

/** A rounded outer corner of a walk: a quarter disc about the corner of the court, starting at this angle from +z toward +x. */
export interface WalkCorner {
  x: number
  z: number
  startDeg: 0 | 90 | 180 | 270
}

function walkPieces(): { strips: Rect[]; corners: WalkCorner[] } {
  const strips: Rect[] = [...EDGE_WALKS]
  const corners: WalkCorner[] = []
  for (const block of BLOCKS) {
    const lot = lotOf(block)
    const closed = (side: Side) => !block.open.includes(side)
    if (closed('west')) strips.push({ x0: block.x0, x1: lot.x0, z0: lot.z0, z1: lot.z1 })
    if (closed('east')) strips.push({ x0: lot.x1, x1: block.x1, z0: lot.z0, z1: lot.z1 })
    if (closed('north')) strips.push({ x0: lot.x0, x1: lot.x1, z0: block.z0, z1: lot.z0 })
    if (closed('south')) strips.push({ x0: lot.x0, x1: lot.x1, z0: lot.z1, z1: block.z1 })
    if (closed('south') && closed('east')) corners.push({ x: lot.x1, z: lot.z1, startDeg: 0 })
    if (closed('north') && closed('east')) corners.push({ x: lot.x1, z: lot.z0, startDeg: 90 })
    if (closed('north') && closed('west')) corners.push({ x: lot.x0, z: lot.z0, startDeg: 180 })
    if (closed('south') && closed('west')) corners.push({ x: lot.x0, z: lot.z1, startDeg: 270 })
  }
  return { strips, corners }
}

const WALK_PIECES = walkPieces()
/** The walks as straight strips, and the quarter discs that round the corners where two strips meet. */
export const WALK_STRIPS: readonly Rect[] = WALK_PIECES.strips
export const WALK_CORNERS: readonly WalkCorner[] = WALK_PIECES.corners

/**
 * The asphalt: the whole town except its courts, cut into rectangles along the edges of the
 * courts. It runs on under the walks, which stand on it.
 */
export const ASPHALT: readonly Rect[] = (() => {
  const cuts = (values: number[]) => [...new Set(values)].sort((a, b) => a - b)
  const xs = cuts([TOWN.x0, TOWN.x1, ...LOTS.flatMap((lot) => [lot.x0, lot.x1])])
  const zs = cuts([TOWN.z0, TOWN.z1, ...LOTS.flatMap((lot) => [lot.z0, lot.z1])])
  const cells: Rect[] = []
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j + 1 < zs.length; j++) {
      const cell = { x0: xs[i]!, x1: xs[i + 1]!, z0: zs[j]!, z1: zs[j + 1]! }
      if (!LOTS.some((lot) => within(lot, (cell.x0 + cell.x1) / 2, (cell.z0 + cell.z1) / 2))) cells.push(cell)
    }
  }
  return cells
})()

export type Surface = 'road' | 'walk' | 'lot' | 'outside'

/** What is underfoot at a point. */
export function surfaceAt(x: number, z: number): Surface {
  if (!within(TOWN, x, z)) return 'outside'
  if (LOTS.some((lot) => within(lot, x, z))) return 'lot'
  if (EDGE_WALKS.some((walk) => within(walk, x, z))) return 'walk'
  for (const block of BLOCKS) {
    if (!within(block, x, z)) continue
    // Beyond the corner of the court, the walk is a quarter disc: the rest of the corner is road.
    const lot = lotOf(block)
    const dx = Math.max(lot.x0 - x, x - lot.x1, 0)
    const dz = Math.max(lot.z0 - z, z - lot.z1, 0)
    return dx > 0 && dz > 0 && Math.hypot(dx, dz) > WALK_WIDTH ? 'road' : 'walk'
  }
  return 'road'
}

const HEIGHTS: Record<Surface, number> = { road: ROAD_Y, walk: WALK_Y, lot: LOT_Y, outside: OUTSIDE_Y }

/** Height of the ground at a point. */
export const heightAt = (x: number, z: number) => HEIGHTS[surfaceAt(x, z)]

/** A road: it runs `along` an axis from `from` to `to`, its middle at `centre` on the other axis. */
export interface Road {
  id: string
  along: 'x' | 'z'
  centre: number
  width: number
  from: number
  to: number
}

export const ROADS: readonly Road[] = [
  { id: 'west', along: 'z', centre: -139, width: 40, from: -369, to: 31 },
  { id: 'main', along: 'z', centre: 8, width: 40, from: -369, to: 31 },
  { id: 'east', along: 'z', centre: 148.5, width: 19, from: -287, to: 31 },
  { id: 'north', along: 'x', centre: -307, width: 40, from: -159, to: 168 },
  { id: 'south', along: 'x', centre: -7.5, width: 19, from: -159, to: 158 },
]

/** A part of a road between two crossings, or between a crossing and the edge of the town. */
export interface Stretch {
  from: number
  to: number
  crossingAtFrom: boolean
  crossingAtTo: boolean
}

/** Where the roads that cross (or end at) a road cut it, in order along it. */
function crossingsOf(road: Road): [number, number][] {
  const half = road.width / 2
  return ROADS.filter((other) => other.along !== road.along && other.from <= road.centre + half && other.to >= road.centre - half)
    .map((other): [number, number] => [other.centre - other.width / 2, other.centre + other.width / 2])
    .filter(([from, to]) => to >= road.from && from <= road.to)
    .sort((a, b) => a[0] - b[0])
}

export function stretchesOf(road: Road): Stretch[] {
  const stretches: Stretch[] = []
  let from = road.from
  let crossingAtFrom = false
  for (const [start, end] of crossingsOf(road)) {
    if (start > from) stretches.push({ from, to: start, crossingAtFrom, crossingAtTo: true })
    from = Math.max(from, end)
    crossingAtFrom = true
  }
  if (road.to > from) stretches.push({ from, to: road.to, crossingAtFrom, crossingAtTo: false })
  return stretches
}

/** A zebra crossing: set back from the corner, its bars lying along the road. */
const ZEBRA = { setback: 3, depth: 7, bar: 1.3, pitch: 2.6, margin: 2.5 } as const
/** The lines along a road start this far from a crossing, clear of the zebra. */
const LINE_SETBACK = 13
/** Roads this wide or wider have two lanes each way. */
const WIDE = 30

/** Evenly spaced dashes between two points, with the same gap left at both ends. */
function dashes(from: number, to: number, dash: number, gap: number): [number, number][] {
  const count = Math.floor((to - from + gap) / (dash + gap))
  if (count <= 0) return []
  const start = from + (to - from - (count * dash + (count - 1) * gap)) / 2
  return Array.from({ length: count }, (_, index): [number, number] => {
    const at = start + index * (dash + gap)
    return [at, at + dash]
  })
}

/** A patch of paint given along the road (`s`) and across it from its middle (`t`). */
function paint(road: Road, s0: number, s1: number, t0: number, t1: number): Rect {
  return road.along === 'z'
    ? { x0: road.centre + t0, x1: road.centre + t1, z0: s0, z1: s1 }
    : { x0: s0, x1: s1, z0: road.centre + t0, z1: road.centre + t1 }
}

function roadMarkings(): { white: Rect[]; yellow: Rect[] } {
  const white: Rect[] = []
  const yellow: Rect[] = []
  for (const road of ROADS) {
    const half = road.width / 2
    const bars = dashes(-half + ZEBRA.margin, half - ZEBRA.margin, ZEBRA.bar, ZEBRA.pitch - ZEBRA.bar)
    for (const stretch of stretchesOf(road)) {
      if (stretch.crossingAtFrom) {
        for (const [t0, t1] of bars) white.push(paint(road, stretch.from + ZEBRA.setback, stretch.from + ZEBRA.setback + ZEBRA.depth, t0, t1))
      }
      if (stretch.crossingAtTo) {
        for (const [t0, t1] of bars) white.push(paint(road, stretch.to - ZEBRA.setback - ZEBRA.depth, stretch.to - ZEBRA.setback, t0, t1))
      }
      const from = stretch.from + (stretch.crossingAtFrom ? LINE_SETBACK : 0)
      const to = stretch.to - (stretch.crossingAtTo ? LINE_SETBACK : 0)
      if (to <= from) continue
      if (road.width >= WIDE) {
        // a double line down the middle, and a broken one between the two lanes of each side
        yellow.push(paint(road, from, to, -0.75, -0.3), paint(road, from, to, 0.3, 0.75))
        for (const [s0, s1] of dashes(from, to, 5, 7)) {
          white.push(paint(road, s0, s1, -half / 2 - 0.2, -half / 2 + 0.2), paint(road, s0, s1, half / 2 - 0.2, half / 2 + 0.2))
        }
      } else {
        for (const [s0, s1] of dashes(from, to, 5, 5)) yellow.push(paint(road, s0, s1, -0.22, 0.22))
      }
    }
  }
  return { white, yellow }
}

/** Everything painted on the asphalt. */
export const MARKINGS: { readonly white: readonly Rect[]; readonly yellow: readonly Rect[] } = roadMarkings()
