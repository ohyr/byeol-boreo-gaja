// The shape of the moon's ground, worked out from a formula: a level plain where the player lands,
// craters, rolling hills further out and a ridge round the horizon. `MoonGround.tsx` builds the
// surface from `groundAt`, and everything that stands on the moon asks it how high the ground is.
// No model is loaded for it.

/** Height of the plain in the middle, where the rabbit, the flags and the ship are. */
export const PLAIN_Y = -6
/** The ground reaches this far from the origin along x and along z. */
export const TERRAIN_HALF = 700

export interface Circle {
  x: number
  z: number
  radius: number
}

/** A bowl with a raised rim. */
export interface Crater extends Circle {
  depth: number
}

/** A boulder: where it lies, how long it is, and how it is turned (radians about y, then tipped). */
export interface RockSpot {
  x: number
  z: number
  size: number
  turn: number
  tip: number
}

/** Where the ship stands. The ground is made dead level under it and around it. */
export const SHIP_PAD: Circle = { x: 117.74, z: 18.17, radius: 62 }
/** Where the rabbit sits. */
export const RABBIT_SPOT: Circle = { x: 0, z: -25, radius: 18 }
/** The field of flags behind the rabbit: three rows of ten. */
export const FLAG_FIELD = { x0: -82, x1: 78, z0: -64, z1: -30 } as const
/** Where the player lands. */
export const LANDING: Circle = { x: 0, z: 0, radius: 22 }

/** Places no crater may touch and no boulder may lie in. */
const KEEP_CLEAR: readonly Circle[] = [
  SHIP_PAD,
  RABBIT_SPOT,
  LANDING,
  // the flag field, as a row of rounds
  ...[-66, -33, 0, 33, 62].map((x) => ({ x, z: (FLAG_FIELD.z0 + FLAG_FIELD.z1) / 2, radius: 26 })),
]

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** A number in [0, 1) that depends only on the two whole numbers given. */
function hash(x: number, z: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Smooth noise between -1 and 1: one value per whole-number corner, blended in between. */
function noise(x: number, z: number): number {
  const x0 = Math.floor(x)
  const z0 = Math.floor(z)
  const fx = x - x0
  const fz = z - z0
  const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
  const sz = fz * fz * fz * (fz * (fz * 6 - 15) + 10)
  const near = hash(x0, z0) + (hash(x0 + 1, z0) - hash(x0, z0)) * sx
  const far = hash(x0, z0 + 1) + (hash(x0 + 1, z0 + 1) - hash(x0, z0 + 1)) * sx
  return (near + (far - near) * sz) * 2 - 1
}

/** Several layers of noise, each finer and fainter than the last, each turned so no grid shows. */
function layered(x: number, z: number, layers: number): number {
  let sum = 0
  let weight = 0.5
  let px = x
  let pz = z
  for (let i = 0; i < layers; i++) {
    sum += noise(px, pz) * weight
    weight *= 0.5
    const turned = px * 0.8 - pz * 0.6
    pz = (px * 0.6 + pz * 0.8) * 2.03 + 11.7
    px = turned * 2.03 + 5.3
  }
  return sum
}

/** Numbers between 0 and 1, the same every time, one after another. */
function sequence(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const distance = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)

/** How far a crater's rim spreads beyond its bowl, in radii. */
const CRATER_REACH = 2.1

/**
 * The craters: small ones near the middle, larger ones further out. Each is tried at a place
 * drawn from the sequence and kept only if it touches neither a place to keep clear nor a
 * crater already there.
 */
export const CRATERS: readonly Crater[] = (() => {
  const next = sequence(20220520)
  const craters: Crater[] = []
  const bands = [
    { count: 9, from: 55, to: 250, small: 8, large: 24 },
    { count: 11, from: 250, to: 470, small: 18, large: 52 },
    { count: 6, from: 430, to: 600, small: 42, large: 88 },
  ]
  for (const band of bands) {
    let made = 0
    for (let attempt = 0; attempt < 400 && made < band.count; attempt++) {
      const angle = next() * Math.PI * 2
      const far = band.from + next() * (band.to - band.from)
      const radius = band.small + next() ** 1.6 * (band.large - band.small)
      const crater = { x: Math.cos(angle) * far, z: Math.sin(angle) * far, radius, depth: radius * (radius > 40 ? 0.12 : 0.16) }
      const clear =
        KEEP_CLEAR.every((zone) => distance(crater, zone) > zone.radius + radius * CRATER_REACH) &&
        craters.every((other) => distance(crater, other) > (other.radius + radius) * 1.25)
      if (!clear) continue
      craters.push(crater)
      made++
    }
  }
  return craters
})()

/** How much a crater lowers or raises the ground at a point. */
function craterAt(crater: Crater, x: number, z: number): number {
  const d = Math.hypot(x - crater.x, z - crater.z) / crater.radius
  if (d >= CRATER_REACH) return 0
  const rim = crater.depth * 0.24
  // a bowl up to the rim, then a skirt that falls away outside it
  if (d <= 1) return -crater.depth + (crater.depth + rim) * d * d
  const out = (CRATER_REACH - d) / (CRATER_REACH - 1)
  return rim * out * out
}

/** 0 on the ship's pad, 1 well away from it: the pad is level so the ship stands true. */
const offPad = (x: number, z: number) => smoothstep(SHIP_PAD.radius, SHIP_PAD.radius + 45, Math.hypot(x - SHIP_PAD.x, z - SHIP_PAD.z))

/** Height of the ground at a point. */
export function groundAt(x: number, z: number): number {
  const far = Math.hypot(x, z)
  // barely a ripple in the middle, hills further out
  const swell = 0.9 + 19 * smoothstep(170, 520, far)
  const hills = layered(x / 240 + 3.1, z / 240 - 7.4, 5) * swell * 2
  // a ridge all round, its foot nearer in some directions than in others
  const foot = 470 + 70 * noise(x / 310 + 40, z / 310 + 40)
  const ridge = (34 + 16 * noise(x / 190 - 20, z / 190 + 9)) * smoothstep(foot, foot + 170, far)
  let height = PLAIN_Y + (hills + ridge) * offPad(x, z)
  for (const crater of CRATERS) height += craterAt(crater, x, z)
  return height
}

/**
 * How light the dust is at a point, about 1: paler on the rims of craters, darker on their floors,
 * and mottled everywhere, so that the same patch of texture never looks the same twice.
 */
export function shadeAt(x: number, z: number): number {
  let shade = 1 + layered(x / 85 - 13, z / 85 + 4.5, 3) * 0.22
  for (const crater of CRATERS) {
    const d = Math.hypot(x - crater.x, z - crater.z) / crater.radius
    if (d >= CRATER_REACH) continue
    shade += d <= 0.85 ? -0.1 * (1 - d / 0.85) : 0.12 * (1 - Math.abs(d - 1.05) / (CRATER_REACH - 1.05))
  }
  return shade
}

/**
 * The boulders: some thrown out round the rims of craters, the rest strewn over the ground. Most
 * are small; a few are taller than the player.
 */
export const ROCKS: readonly RockSpot[] = (() => {
  const next = sequence(19690720)
  const rocks: RockSpot[] = []
  const place = (x: number, z: number) => {
    const size = next() < 0.82 ? 1.4 + next() * 3.4 : 6 + next() ** 2 * 13
    const rock = { x, z, size, turn: next() * Math.PI * 2, tip: (next() - 0.5) * 0.5 }
    const clear =
      Math.abs(x) < TERRAIN_HALF - 60 &&
      Math.abs(z) < TERRAIN_HALF - 60 &&
      KEEP_CLEAR.every((zone) => distance(rock, zone) > zone.radius + size) &&
      rocks.every((other) => distance(rock, other) > (other.size + size) * 0.8)
    if (clear) rocks.push(rock)
  }
  for (const crater of CRATERS) {
    const thrown = 2 + Math.floor(next() * 3)
    for (let i = 0; i < thrown; i++) {
      const angle = next() * Math.PI * 2
      const out = crater.radius * (1 + next() * 0.7)
      place(crater.x + Math.cos(angle) * out, crater.z + Math.sin(angle) * out)
    }
  }
  for (let i = 0; i < 46; i++) {
    const angle = next() * Math.PI * 2
    const out = 34 + next() ** 1.3 * 420
    place(Math.cos(angle) * out, Math.sin(angle) * out)
  }
  return rocks
})()

/** Rocks this long or longer cannot be walked through; the smaller ones lie underfoot. */
export const SOLID_ROCK_SIZE = 3.2
