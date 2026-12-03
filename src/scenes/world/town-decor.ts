// What stands on the town's ground besides the buildings: street lamps along the walks, trees,
// and a sign over the main road that says which way each place is. All of it is built in code.

import { BLOCKS, EDGE_WALKS, lotOf, type Block } from './town-plan'
import { LIBRARY, MUSEUM, NPCS, OBSERVATORY, SHUTTLE, WITCH_HOUSE } from './world-data'

/** A street lamp: where its post stands, and which way its arm reaches (0 is +z, 90 is +x). */
export interface LampSpot {
  x: number
  z: number
  facingDeg: number
}

export interface TreeSpot {
  x: number
  z: number
  scale: number
  /** A pointed tree or a round one. */
  kind: 'pine' | 'round'
  /** How far it is turned, in radians, so that no two look alike. */
  turn: number
}

/** How far a lamp post stands from the kerb, and how far its lamp hangs out over the road. */
const LAMP_INSET = 2.2
export const LAMP_REACH = 4.4
/** How far a tree on a walk stands from the kerb: near the inner edge, clear of the lamps. */
const TREE_INSET = 7.4

/** The sign over the main road, north of the crossing where people arrive: two posts and the boards between them. */
export const GANTRY = { z: -30, west: -17, east: 33 } as const

/** `count` points spread evenly from `from` to `to`, both ends included. */
const spread = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, index) => (count === 1 ? (from + to) / 2 : from + ((to - from) * index) / (count - 1)))
/** The points halfway between each pair of neighbours. */
const between = (points: readonly number[]) => points.slice(1).map((point, index) => (point + points[index]!) / 2)

const CLOSED_BLOCKS: readonly Block[] = BLOCKS.filter((block) => block.open.length === 0)
/** Where the lamps stand along the long sides and the short sides of a block. */
const longSide = (block: Block) => spread(block.z0 + 25, block.z1 - 25, 6)
const shortSide = (block: Block) => [block.x0 + 30, block.x1 - 30]

const distance = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
const NPC_SPOTS = NPCS.map((npc) => ({ x: npc.model.position[0], z: npc.model.position[2] }))
const GANTRY_POSTS = [
  { x: GANTRY.west, z: GANTRY.z },
  { x: GANTRY.east, z: GANTRY.z },
]

export const LAMPS: readonly LampSpot[] = [
  ...CLOSED_BLOCKS.flatMap((block): LampSpot[] => [
    ...longSide(block).flatMap((z) => [
      { x: block.x0 + LAMP_INSET, z, facingDeg: 270 },
      { x: block.x1 - LAMP_INSET, z, facingDeg: 90 },
    ]),
    ...shortSide(block).flatMap((x) => [
      { x, z: block.z0 + LAMP_INSET, facingDeg: 180 },
      { x, z: block.z1 - LAMP_INSET, facingDeg: 0 },
    ]),
  ]),
  // the far sides of the two outer roads
  ...spread(-345, 7, 9).map((z) => ({ x: EDGE_WALKS[0]!.x1 - LAMP_INSET, z, facingDeg: 90 })),
  ...spread(-262, 6, 7).map((z) => ({ x: EDGE_WALKS[1]!.x0 + LAMP_INSET, z, facingDeg: 270 })),
].filter((lamp) => GANTRY_POSTS.every((post) => distance(lamp, post) > 6))

/** Round places where nothing may be planted: the buildings and the ship, with room to walk round them. */
export const KEEP_CLEAR: readonly { x: number; z: number; radius: number }[] = [
  { x: OBSERVATORY.position[0], z: OBSERVATORY.position[2], radius: 34 },
  { x: MUSEUM.position[0], z: MUSEUM.position[2], radius: 38 },
  { x: WITCH_HOUSE.position[0], z: WITCH_HOUSE.position[2], radius: 22 },
  { x: SHUTTLE.position[0], z: SHUTTLE.position[2], radius: 54 },
  // the library is long: three rounds along it
  ...[-36, 0, 36].map((along) => ({ x: LIBRARY.position[0], z: LIBRARY.position[2] + along, radius: 30 })),
  // nobody's view of an NPC from the road is blocked
  ...NPC_SPOTS.map((npc) => ({ ...npc, radius: 16 })),
  ...GANTRY_POSTS.map((post) => ({ ...post, radius: 10 })),
]

/** A number between 0 and 1 that depends only on `seed`. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

const planted = (spots: readonly { x: number; z: number }[]): TreeSpot[] =>
  spots
    .filter((spot) => KEEP_CLEAR.every((zone) => distance(spot, zone) > zone.radius))
    .map((spot, index) => {
      const seed = spot.x * 0.71 + spot.z * 1.37 + index
      return { ...spot, scale: 0.85 + noise(seed) * 0.4, kind: noise(seed + 5) > 0.45 ? 'pine' : 'round', turn: noise(seed + 9) * Math.PI * 2 }
    })

export const TREES: readonly TreeSpot[] = planted([
  // on the walks, between the lamps
  ...CLOSED_BLOCKS.flatMap((block) => [
    ...between(longSide(block)).flatMap((z) => [
      { x: block.x0 + TREE_INSET, z },
      { x: block.x1 - TREE_INSET, z },
    ]),
    { x: (block.x0 + block.x1) / 2, z: block.z0 + TREE_INSET },
    { x: (block.x0 + block.x1) / 2, z: block.z1 - TREE_INSET },
  ]),
  // in the courts, along the sides away from the main road and along the far ends
  ...CLOSED_BLOCKS.flatMap((block) => {
    const lot = lotOf(block)
    const awayFromMainRoad = block.x0 < 0 ? lot.x0 + 7 : lot.x1 - 7
    return [
      ...spread(lot.z0 + 12, lot.z1 - 14, 8).map((z) => ({ x: awayFromMainRoad, z })),
      ...spread(lot.x0 + 22, lot.x1 - 22, 3).map((x) => ({ x, z: lot.z0 + 8 })),
    ]
  }),
])
