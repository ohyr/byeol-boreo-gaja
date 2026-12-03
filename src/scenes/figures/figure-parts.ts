import {
  BackSide,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  LatheGeometry,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type MeshMatcapMaterial,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { angular, egg, ellipsoid, limb, rounded, SHAPES, star, toonMaterial } from '@/scenes/avatar/parts'

// The pieces of the two figures, in the mascot's units: it stands on its origin, faces +z and its
// head is 4.4 units up. Each piece is shared by every copy of its figure.

export type Profile = readonly (readonly [radius: number, y: number])[]

/** A shape turned on a lathe from a profile listed bottom to top, so that its faces look outward. */
export function lathe(profile: Profile, segments = 28, phiStart = 0, phiLength = Math.PI * 2) {
  return new LatheGeometry(
    profile.map(([radius, y]) => new Vector2(radius, y)),
    segments,
    phiStart,
    phiLength,
  )
}

/** A thin round line along a path through `points`. */
export function line(points: readonly Vector3[], radius: number) {
  return new TubeGeometry(new CatmullRomCurve3([...points]), points.length * 8, radius, 5)
}

/** The radius of a lathe profile at height `y`, read between its points. */
function radiusAt(profile: Profile, y: number): number {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1]!
    const [r1, y1] = profile[i]!
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
  }
  return profile[0]![0]
}

/** A point on a lathe's surface: `phi` 0 is straight ahead (+z), a quarter turn is +x. */
export const onLathe = (radius: number, y: number, phi: number) => new Vector3(radius * Math.sin(phi), y, radius * Math.cos(phi))

// ---- the fortune teller: a white rabbit in a magician's top hat and a starry cape ----

/**
 * The cape hangs from the shoulders and flares to the ankles. It covers the back and the sides and
 * is open in front: `CAPE_OPEN` is the width of the opening, as an angle.
 */
const CAPE: Profile = [
  [1.34, 0.38],
  [1.27, 0.62],
  [1.13, 1.35],
  [1.0, 2.05],
  [0.84, 2.42],
  [0.62, 2.62],
]
const CAPE_OPEN = (196 / 180) * Math.PI
const CAPE_FROM = CAPE_OPEN / 2
const CAPE_TO = Math.PI * 2 - CAPE_OPEN / 2
const CAPE_CLOTH = lathe(CAPE, 30, CAPE_FROM, CAPE_TO - CAPE_FROM)

/** Ink along the cape's hem and its two front edges: a single sheet has no outline of its own. */
const CAPE_EDGES = mergeGeometries([
  line(
    Array.from({ length: 13 }, (_, i) => onLathe(CAPE[0]![0] + 0.01, CAPE[0]![1], CAPE_FROM + ((CAPE_TO - CAPE_FROM) * i) / 12)),
    0.035,
  ),
  ...[CAPE_FROM, CAPE_TO].map((phi) =>
    line(
      CAPE.map(([radius, y]) => onLathe(radius + 0.01, y, phi)),
      0.035,
    ),
  ),
])

/** Stars on the back of the cape: [angle round it, height, size]. Half a turn is the middle of the back. */
const CAPE_STARS = [
  [Math.PI, 1.95, 0.17],
  [Math.PI - 0.5, 1.45, 0.14],
  [Math.PI + 0.55, 1.15, 0.16],
  [Math.PI - 0.15, 0.85, 0.13],
  [Math.PI - 1.0, 0.8, 0.15],
  [Math.PI + 1.0, 1.75, 0.13],
  [Math.PI + 0.3, 0.6, 0.11],
] as const

/** Where each star sits on the cape and which way it faces: out from the cape. */
export const CAPE_STAR_SPOTS = CAPE_STARS.map(([phi, y, size]) => ({
  position: onLathe(radiusAt(CAPE, y) + 0.02, y, phi).toArray(),
  turn: phi,
  size,
}))

/** A top hat, a little taller than it is wide, its crown widening toward the top. Stands on the origin. */
const TOP_HAT: Profile = [
  [0, 0],
  [0.6, 0],
  [0.64, 0.04],
  [0.62, 0.08],
  [0.35, 0.09],
  [0.34, 0.13],
  [0.4, 0.85],
  [0.38, 0.9],
  [0, 0.9],
]

/** A magician's wand, black with a white tip, held in the middle: its origin is the grip, the tip is up. */
const WAND = new CylinderGeometry(0.045, 0.05, 1.1, 10).translate(0, 0.3, 0)
const WAND_TIP = new CylinderGeometry(0.05, 0.05, 0.2, 10).translate(0, 0.78, 0)
export const WAND_STAR_HEIGHT = 1.02

export const RABBIT = {
  head: rounded(egg(1.12, 1.05, 0.9, 1.02)),
  torso: SHAPES.torso,
  arm: SHAPES.arm,
  leg: SHAPES.leg,
  foot: rounded(ellipsoid(0.3, 0.19, 0.46), 0.06),
  ear: rounded(ellipsoid(0.27, 1.0, 0.16, 20), 0.06),
  earInside: ellipsoid(0.13, 0.72, 0.05),
  /** The other ear is folded halfway up: a lower half and an upper half. */
  earLower: rounded(ellipsoid(0.27, 0.56, 0.16, 18), 0.06),
  earLowerInside: ellipsoid(0.12, 0.4, 0.05),
  earUpper: rounded(ellipsoid(0.25, 0.5, 0.15, 18), 0.06),
  eye: ellipsoid(0.12, 0.2, 0.06),
  shine: ellipsoid(0.042, 0.055, 0.03),
  nose: ellipsoid(0.1, 0.07, 0.06),
  /** Half of the "ω" of its mouth. */
  mouthHalf: new TorusGeometry(0.065, 0.019, 6, 14, Math.PI).rotateZ(Math.PI),
  whisker: new CylinderGeometry(0.016, 0.016, 0.5, 5).rotateZ(Math.PI / 2),
  blush: ellipsoid(0.16, 0.09, 0.04),
  bowWing: rounded(ellipsoid(0.2, 0.13, 0.08), 0.04),
  bowKnot: rounded(ellipsoid(0.08, 0.08, 0.07), 0.035),
  topHat: rounded(lathe(TOP_HAT), 0.06),
  hatBand: rounded(new TorusGeometry(0.355, 0.06, 8, 28).rotateX(Math.PI / 2), 0.03),
  badge: angular(star(0.15, 0.05), 0.035),
  cape: { cloth: CAPE_CLOTH, edges: CAPE_EDGES },
  capeStar: star(1, 0.04),
  wand: rounded(WAND, 0.03),
  wandTip: WAND_TIP,
  wandStar: angular(star(0.2, 0.07), 0.04),
  sparkle: star(0.07, 0.02),
} as const

// ---- the moon rabbit: pounding rice cakes in a mortar with a wooden mallet ----

/**
 * How the moon rabbit is put together, in its own units. It bows from the hips and swings the
 * mallet from the shoulders, both paws on the handle. Its body is turned a little to its right, so
 * the raised mallet does not hide its face; the mortar stands where the mallet's head comes down.
 */
export const MOON_MILL = {
  /** The hips, which the upper body turns and leans about. */
  hips: [0, 0.9, 0],
  /** How far the upper body is turned to the right, toward the mortar, in radians. */
  turn: -0.6,
  /** The line through both shoulders, which the arms and the mallet swing about, from the hips. */
  shoulders: [0, 1.1, 0.2],
  /** How far apart the shoulders are, and how far the arms turn in to meet on the handle. */
  shoulderX: 0.74,
  armTurnIn: 0.6,
  /** Where the paws hold the handle, and where the middle of the mallet's head is, below the shoulders. */
  grip: 0.75,
  head: 2.0,
  /** How far ahead of the turned body the mallet comes down: the middle of the mortar. Then its size. */
  mortarReach: 2.09,
  mortarHeight: 1.09,
  mortarRadius: 0.72,
  /** The top of the dough in the bowl. */
  doughTop: 0.884,
} as const

/** A wooden mortar: a foot, a narrow waist and a deep bowl with its floor halfway up. */
const MORTAR: Profile = [
  [0, 0],
  [0.66, 0],
  [0.64, 0.1],
  [0.47, 0.32],
  [0.5, 0.45],
  [0.7, 0.98],
  [MOON_MILL.mortarRadius, 1.05],
  [0.66, MOON_MILL.mortarHeight],
  [0.57, 1.06],
  [0.5, 0.9],
  [0.36, 0.72],
  [0, 0.7],
]
const DOUGH_FLOOR = 0.7

/** The mallet: a handle from just above the paws down to a heavy round head, its axis across the swing. */
const MALLET_HANDLE = new CylinderGeometry(0.06, 0.065, 1.4, 10).translate(0, -0.55, 0)
const MALLET_HEAD = new CylinderGeometry(0.28, 0.28, 0.75, 20).rotateX(Math.PI / 2).translate(0, -(MOON_MILL.head - MOON_MILL.grip), 0)

/** The middle of the mortar's foot, from the rabbit's feet: ahead of it and to its right. */
export const MORTAR_SPOT = [
  MOON_MILL.mortarReach * Math.sin(MOON_MILL.turn),
  0,
  MOON_MILL.mortarReach * Math.cos(MOON_MILL.turn),
] as const

export const MOON_RABBIT = {
  arm: rounded(limb(0.19, 0.8), 0.06),
  headband: rounded(new TorusGeometry(1, 0.075, 8, 40).rotateX(Math.PI / 2).scale(1.03, 1, 0.94), 0.035),
  knot: rounded(ellipsoid(0.13, 0.1, 0.09), 0.035),
  tail: rounded(ellipsoid(0.075, 0.27, 0.03).translate(0, -0.24, 0), 0.03),
  mortar: rounded(lathe(MORTAR, 30), 0.05),
  /** A mound of dough, standing on its own origin: the floor of the bowl. */
  dough: rounded(new SphereGeometry(0.46, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1), 0.03),
  doughFloor: DOUGH_FLOOR,
  handle: rounded(MALLET_HANDLE, 0.035),
  malletHead: rounded(MALLET_HEAD, 0.05),
} as const

// ---- the pilot: a bear cub in a space suit, a glass bubble for a helmet ----

/** The helmet: a glass bubble this large, its middle this high. */
export const HELMET = { radius: 1.32, y: 3.3 } as const
const BUBBLE = new SphereGeometry(HELMET.radius, 36, 26)

/**
 * A curved streak of light on the glass near its upper left rim, as the viewer sees it (+x is on the
 * viewer's right), and a dot of light past its end. Both lie on the bubble's surface.
 */
const GLINT_RING = 1.08
const onBubble = (ring: number) => Math.sqrt((HELMET.radius + 0.01) ** 2 - ring ** 2)
const GLINT = new TorusGeometry(GLINT_RING, 0.05, 6, 20, Math.PI * 0.25)
  .rotateZ(Math.PI * 0.58)
  .scale(1, 1, 0.4)
  .translate(0, 0, onBubble(GLINT_RING))
const GLINT_DOT_AT = Math.PI * 0.9
const GLINT_DOT = new SphereGeometry(0.065, 10, 8).translate(
  Math.cos(GLINT_DOT_AT) * GLINT_RING,
  Math.sin(GLINT_DOT_AT) * GLINT_RING,
  onBubble(GLINT_RING),
)

export const ASTRONAUT = {
  torso: rounded(egg(0.95, 1.1, 0.88, 0.85)),
  arm: rounded(limb(0.22, 0.48), 0.06),
  glove: rounded(ellipsoid(0.25, 0.23, 0.25), 0.05),
  leg: rounded(limb(0.3, 0.28, 1.1), 0.06),
  boot: rounded(ellipsoid(0.34, 0.22, 0.44), 0.06),
  panel: rounded(new RoundedBoxGeometry(0.62, 0.42, 0.12, 2, 0.05), 0.04),
  button: ellipsoid(0.065, 0.065, 0.04, 10),
  backpack: rounded(new RoundedBoxGeometry(1.3, 1.35, 0.55, 3, 0.18)),
  stripe: rounded(new RoundedBoxGeometry(1.36, 0.24, 0.61, 2, 0.08), 0.04),
  collar: rounded(new TorusGeometry(0.82, 0.16, 10, 36).rotateX(Math.PI / 2), 0.05),
  bubble: rounded(BUBBLE),
  glass: BUBBLE,
  glint: GLINT,
  glintDot: GLINT_DOT,
  antenna: rounded(new CapsuleGeometry(0.05, 0.55, 4, 8).translate(0, 0.32, 0), 0.04),
  antennaBall: rounded(ellipsoid(0.17, 0.17, 0.17), 0.05),
  head: rounded(egg(0.98, 0.92, 0.82, 0.9)),
  ear: rounded(ellipsoid(0.26, 0.26, 0.17), 0.05),
  earInside: ellipsoid(0.15, 0.15, 0.05),
  muzzle: rounded(ellipsoid(0.4, 0.28, 0.24), 0.04),
  nose: ellipsoid(0.12, 0.08, 0.07),
  eye: ellipsoid(0.12, 0.17, 0.06),
  shine: ellipsoid(0.045, 0.055, 0.03),
  shineSmall: ellipsoid(0.022, 0.022, 0.02),
  /** An open, happy mouth: the lower half of a disc, and a tongue in it. */
  mouth: new CircleGeometry(0.13, 18, Math.PI, Math.PI),
  tongue: new CircleGeometry(0.065, 12, Math.PI, Math.PI).scale(1, 0.8, 1),
  blush: ellipsoid(0.15, 0.09, 0.04),
} as const

// ---- surfaces ----

/** The inside of a sheet, such as the cape's lining: the same shading, seen from the back. */
const linings = new Map<string, MeshMatcapMaterial>()
export function liningMaterial(base: string, shade: string): MeshMatcapMaterial {
  const key = `${base}/${shade}`
  let lining = linings.get(key)
  if (!lining) {
    lining = toonMaterial(base, shade).clone()
    lining.side = BackSide
    linings.set(key, lining)
  }
  return lining
}

/** The deep blue seen through the glass of the helmet, behind the face: the far wall of the bubble, from inside. */
export const HELMET_INSIDE = new MeshBasicMaterial({ color: '#2f4189', side: BackSide, toneMapped: false })
/** A faint sheen over the front of the glass. */
export const GLASS = new MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.14, depthWrite: false, toneMapped: false })
export const GLINT_MATERIAL = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
export const SHINE_MATERIAL = GLINT_MATERIAL
export const MOUTH_MATERIAL = new MeshBasicMaterial({ color: '#5b2232', toneMapped: false })
export const TONGUE_MATERIAL = new MeshBasicMaterial({ color: '#ff7f95', toneMapped: false })
export const NOSE_PINK = new MeshBasicMaterial({ color: '#ff8fab', toneMapped: false })
