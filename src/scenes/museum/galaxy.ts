// Turns the galaxy model into something that reads as a galaxy.
//
// The model is a bare cloud of 50,000 points, nearly all of them the same pale white, lying in a
// plane that is not lined up with any axis. Drawn as it is, the points pile up into a white blob.
// Here the cloud is laid flat and centred, and every point gets a colour, a brightness and a size
// from where it sits: a warm core, white inner arms, blue outer arms, and a sprinkling of pink
// star-forming regions and bright blue giants. Brightness follows how crowded a star's surroundings
// are, so the middle glows without burning out and lone stars at the rim still show.
//
// Plain arithmetic on arrays, no three.js: the scene wraps the result in a geometry.

type V3 = [number, number, number]

export interface DiscFrame {
  /** The crowded middle of the cloud. */
  centre: V3
  /** Two directions lying in the disc and the one sticking out of it; unit length, at right angles. */
  across: V3
  along: V3
  normal: V3
}

export interface GalaxyPoints {
  /** x, y, z per star: disc in the XZ plane, centre at the origin, +Y out of the disc. */
  positions: Float32Array
  /** r, g, b per star as displayed (brightness already folded in). */
  colors: Float32Array
  /** Diameter of each star's glow, in the same units as the positions. */
  sizes: Float32Array
  /** The way to turn the disc about +Y so that its arms trail behind: 1 for a positive rotation, -1 for a negative one. */
  turn: 1 | -1
}

/** Stars wider than this fraction of the radius are the showpieces (giants, nebulae); the scene makes them twinkle. */
export const GIANT_SIZE = 0.025

/**
 * How fast a star's glow fades from its middle to its edge: exp(-GLOW_FALLOFF · r²), r from 0 to 1.
 * The scene's shader draws exactly this, which is how the light a star adds can be worked out here.
 */
export const GLOW_FALLOFF = 6

/** The light one glow adds, as a share of the square it is drawn in. */
const GLOW_AREA = ((1 - Math.exp(-GLOW_FALLOFF)) / GLOW_FALLOFF) * (Math.PI / 4)

/** However crowded it gets, a star keeps at least this much of its brightness. */
const FAINTEST = 0.04

/** The dimmest an ordinary star comes out next to the brightest of its neighbours. */
const FAINT_STAR = 0.3
/** The average of FAINT_STAR + (1 - FAINT_STAR) · u² for u spread evenly over 0 to 1. */
const MEAN_LUCK = FAINT_STAR + (1 - FAINT_STAR) / 3

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v: V3): V3 => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
/** 0 up to `from`, 1 from `to` on, a smooth climb in between. */
const ramp = (from: number, to: number, value: number) => {
  const k = clamp01((value - from) / (to - from))
  return k * k * (3 - 2 * k)
}

/** A repeatable number in [0, 1) for star `index`; `salt` gives independent series. */
export function starNoise(index: number, salt = 0): number {
  let h = (index * 3 + salt + 0x9e3779b9) | 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The direction a symmetric 3×3 matrix stretches most, by repeated multiplication. */
function dominantAxis(m: readonly V3[], seed: V3): V3 {
  let v = unit(seed)
  for (let i = 0; i < 120; i++) v = unit([dot(m[0]!, v), dot(m[1]!, v), dot(m[2]!, v)])
  return v
}

/** Finds the plane and the middle of a flat cloud of points (x, y, z, x, y, z, …). */
export function discFrame(points: ArrayLike<number>): DiscFrame {
  const count = Math.floor(points.length / 3)
  const mean: V3 = [0, 0, 0]
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) mean[k]! += points[i * 3 + k]! / count

  const spread: V3[] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  for (let i = 0; i < count; i++) {
    const d: V3 = [points[i * 3]! - mean[0], points[i * 3 + 1]! - mean[1], points[i * 3 + 2]! - mean[2]]
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) spread[a]![b]! += (d[a]! * d[b]!) / count
  }

  // The two widest directions span the disc; what is left over is its axis.
  const across = dominantAxis(spread, [0.61, 0.53, 0.59])
  const width = dot(across, [dot(spread[0]!, across), dot(spread[1]!, across), dot(spread[2]!, across)])
  const rest = spread.map((row, a) => row.map((value, b) => value - width * across[a]! * across[b]!) as V3)
  const leaning = dominantAxis(rest, cross(across, [0.3, -0.7, 0.64]))
  // Repeated multiplication leaves a trace of the first direction in the second; take it out.
  const lean = dot(leaning, across)
  const along = unit([leaning[0] - lean * across[0], leaning[1] - lean * across[1], leaning[2] - lean * across[2]])
  // across, normal, along is a right-handed set, so the cloud is turned and never mirrored. Which
  // way a stretch direction comes out pointing is an accident of the arithmetic; settle it, so the
  // same model always lands the same way up.
  let normal = unit(cross(along, across))
  const largest = normal.reduce((most, value) => (Math.abs(value) > Math.abs(most) ? value : most), 0)
  let side = across
  if (largest < 0) {
    normal = [-normal[0], -normal[1], -normal[2]]
    side = [-across[0], -across[1], -across[2]]
  }

  // The average sits near the core but not on it when the arms are lopsided; a few rounds of
  // averaging only the nearby stars walk it onto the densest spot.
  let centre = mean
  const reach = Math.sqrt(width) * 0.35
  for (let round = 0; round < 4; round++) {
    const sum: V3 = [0, 0, 0]
    let near = 0
    for (let i = 0; i < count; i++) {
      const x = points[i * 3]!
      const y = points[i * 3 + 1]!
      const z = points[i * 3 + 2]!
      if (Math.hypot(x - centre[0], y - centre[1], z - centre[2]) > reach) continue
      sum[0] += x
      sum[1] += y
      sum[2] += z
      near++
    }
    if (near === 0) break
    centre = [sum[0] / near, sum[1] / near, sum[2] / near]
  }

  return { centre, across: side, along, normal }
}

// Colours as they should appear on screen, from the middle outwards.
const CORE: V3 = [1.0, 0.76, 0.46]
const INNER: V3 = [1.0, 0.89, 0.7]
const ARM: V3 = [0.7, 0.82, 1.0]
const RIM: V3 = [0.46, 0.62, 1.0]
const NEBULA: V3 = [1.0, 0.4, 0.6]
const GIANT: V3 = [0.84, 0.92, 1.0]

/** The colour of an ordinary star at `t` (0 at the centre, 1 at the galaxy's nominal radius). */
export function discColor(t: number): V3 {
  const [from, to, k] =
    t < 0.14 ? [CORE, INNER, t / 0.14] : t < 0.6 ? [INNER, ARM, (t - 0.14) / 0.46] : [ARM, RIM, clamp01((t - 0.6) / 0.6)]
  return [mix(from[0], to[0], k), mix(from[1], to[1], k), mix(from[2], to[2], k)]
}

/**
 * How bright the disc should look at `t`, seen face on, when the glows of all its ordinary stars
 * are added up: 1 is a pixel at full strength. Nearly that in the middle, a faint haze by the rim.
 */
export function discGlow(t: number): number {
  return mix(0.2, 0.95, Math.exp(-t * 5))
}

/**
 * The brightest a single ordinary star may be at `t`. Where the inner arms are packed tight, stars
 * at full strength would add up to plain white; held back, they keep their colour.
 */
export function brightestStar(t: number): number {
  return mix(0.4, 1, ramp(0.1, 0.7, t))
}

/**
 * Stars per unit of area around each star, in a disc whose stars lie at the distances `t` from the
 * centre. Counted over the ring between a star's neighbours in the order of distance, so every
 * count rests on the same number of stars, however thin they are spread.
 */
export function crowding(t: ArrayLike<number>): Float32Array {
  const count = t.length
  const order = Uint32Array.from({ length: count }, (_, i) => i).sort((a, b) => t[a]! - t[b]!)
  const reach = Math.max(4, Math.round(count / 125))
  const result = new Float32Array(count)
  for (let rank = 0; rank < count; rank++) {
    const first = rank - reach
    const last = Math.min(count - 1, rank + reach)
    const inner = first <= 0 ? 0 : t[order[first]!]!
    const outer = t[order[last]!]!
    const area = Math.PI * (outer * outer - inner * inner)
    result[order[rank]!] = area > 0 ? (last - Math.max(0, first)) / area : Infinity
  }
  return result
}

/**
 * Which way the spiral arms wind, as the turn about +Y that leaves them trailing behind, the way
 * the arms of real galaxies do: 1 for a positive rotation (counterclockwise seen from +Y), -1 for a
 * negative one. `positions` is a disc lying in the XZ plane around the origin.
 *
 * Along an arm, the angle around the centre and the logarithm of the distance from it change in
 * step. For each candidate pitch every star becomes an arrow, and the arrows line up when the stars
 * follow arms of that pitch; whichever pitch lines them up best gives the winding.
 */
export function trailingTurn(positions: ArrayLike<number>, radius: number): 1 | -1 {
  const count = Math.floor(positions.length / 3)
  const step = Math.max(1, Math.floor(count / 12_000))
  const angles: number[] = []
  const depths: number[] = []
  for (let i = 0; i < count; i += step) {
    const x = positions[i * 3]!
    const z = positions[i * 3 + 2]!
    const t = Math.hypot(x, z) / radius
    // The crowded middle has no arms and the far outskirts are too thin to say.
    if (t < 0.15 || t > 1.3) continue
    angles.push(Math.atan2(-z, x))
    depths.push(Math.log(t))
  }

  let best = 0
  let winding = 0
  for (let arms = 1; arms <= 4; arms++) {
    // Pitches near zero are spokes and bars, not spirals; they say nothing about winding.
    for (let pitch = 0.75; pitch <= 8; pitch += 0.25) {
      for (const sign of [1, -1]) {
        let re = 0
        let im = 0
        for (let k = 0; k < angles.length; k++) {
          const phase = arms * angles[k]! + sign * pitch * depths[k]!
          re += Math.cos(phase)
          im += Math.sin(phase)
        }
        const strength = re * re + im * im
        if (strength > best) {
          best = strength
          winding = sign
        }
      }
    }
  }
  // The phase stays put along an arm when the angle falls as the distance grows: the arm sweeps
  // backwards on its way out, which is trailing for a counterclockwise turn.
  return winding >= 0 ? 1 : -1
}

/**
 * Lays the cloud flat, scales it so that nine stars in ten lie within `radius` of the centre, and
 * dresses each star. `tints` (r, g, b per star, 0 to 1) are the model's own colours; they are
 * nearly white but keep a little of its star-to-star variation.
 */
export function buildGalaxy(points: ArrayLike<number>, tints: ArrayLike<number> | null, radius: number): GalaxyPoints {
  const count = Math.floor(points.length / 3)
  const frame = discFrame(points)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)

  const distances = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const d: V3 = [points[i * 3]! - frame.centre[0], points[i * 3 + 1]! - frame.centre[1], points[i * 3 + 2]! - frame.centre[2]]
    positions[i * 3] = dot(d, frame.across)
    positions[i * 3 + 1] = dot(d, frame.normal)
    positions[i * 3 + 2] = dot(d, frame.along)
    distances[i] = Math.hypot(positions[i * 3]!, positions[i * 3 + 2]!)
  }
  const ninth = Float32Array.from(distances).sort()[Math.floor((count - 1) * 0.9)] || 1
  const scale = radius / ninth
  // From here on distances are in radii: 1 is the nominal edge.
  for (let i = 0; i < count; i++) distances[i]! /= ninth
  const crowd = crowding(distances)

  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) positions[i * 3 + k]! *= scale
    const t = distances[i]!
    const kind = starNoise(i, 1)

    let color: V3
    let brightness: number
    let size: number

    // Showpieces are rare where stars are packed; a crowd of them would be one white smear.
    const room = ramp(0.15, 0.55, t)
    if (t < 1.25 && kind < 0.025 * room) {
      // Star-forming regions: soft pink patches along the arms.
      color = NEBULA
      brightness = 0.45
      size = 0.028 + 0.016 * starNoise(i, 2)
    } else if (kind > 1 - 0.009 * room) {
      // Giants: the few stars that stand out on their own.
      color = GIANT
      brightness = 0.9
      size = 0.028 + 0.03 * starNoise(i, 2)
    } else {
      size = 0.009 + 0.011 * starNoise(i, 2) ** 2
      // Each star's share of the glow its neighbourhood should add up to...
      const share = discGlow(t) / (crowd[i]! * GLOW_AREA * size * size)
      // ...handed out unevenly: many faint stars and a few bright ones, the same light in all.
      const luck = FAINT_STAR + (1 - FAINT_STAR) * starNoise(i, 4) ** 2
      brightness = Math.max(FAINTEST, Math.min(brightestStar(t), share / MEAN_LUCK) * luck)
      // Some stars run a little warmer, some a little bluer.
      const base = discColor(t)
      const warmth = (starNoise(i, 3) - 0.5) * 0.24
      color = [clamp01(base[0] + warmth), base[1], clamp01(base[2] - warmth)]
      if (tints) {
        const own: V3 = [tints[i * 3]!, tints[i * 3 + 1]!, tints[i * 3 + 2]!]
        const peak = Math.max(own[0], own[1], own[2]) || 1
        color = [color[0] * mix(1, own[0] / peak, 0.3), color[1] * mix(1, own[1] / peak, 0.3), color[2] * mix(1, own[2] / peak, 0.3)]
      }
    }

    colors[i * 3] = color[0] * brightness
    colors[i * 3 + 1] = color[1] * brightness
    colors[i * 3 + 2] = color[2] * brightness
    sizes[i] = size * radius
  }

  return { positions, colors, sizes, turn: trailingTurn(positions, radius) }
}
