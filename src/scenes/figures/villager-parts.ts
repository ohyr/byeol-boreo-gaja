import { CircleGeometry, CylinderGeometry, ExtrudeGeometry, Shape, SplineCurve, TorusGeometry, Vector2, Vector3, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { angular, egg, ellipsoid, limb, rounded, star, type Outlined } from '@/scenes/avatar/parts'
import { lathe, line, onLathe, type Profile } from './figure-parts'

// The pieces of the three villagers who keep the observatory, the library and the museum, in the
// mascot's units: each stands on its origin, faces +z, and its head is about 4.4 units up.

/** A flat plate cut to the outline through `points` (x, y), `depth` thick, centred on z = 0. */
function plate(points: readonly (readonly [number, number])[], depth: number) {
  const outline = new Shape()
  points.forEach(([x, y], i) => (i === 0 ? outline.moveTo(x, y) : outline.lineTo(x, y)))
  outline.closePath()
  return new ExtrudeGeometry(outline, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
}

/** A thin round line through `points` with an ink line around it, like every other part. */
function strand(points: readonly Vector3[], radius: number, ink = 0.03): Outlined {
  return { fill: line(points, radius), hull: line(points, radius + ink) }
}

/** Puffs of hair, [x, y, z, rx, ry, rz], mirrored to both sides when x is not 0, as one shape. */
function puffs(list: readonly (readonly [number, number, number, number, number, number])[]): BufferGeometry {
  const pieces = list.flatMap(([x, y, z, rx, ry, rz]) =>
    (x === 0 ? [0] : [x, -x]).map((at) => ellipsoid(rx, ry, rz, 14).translate(at, y, z)),
  )
  return mergeGeometries(pieces)
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

/** A profile with its corners rounded off: a smooth curve through its points, in `steps` pieces. */
function smoothed(profile: Profile, steps: number): Profile {
  return new SplineCurve(profile.map(([radius, y]) => new Vector2(radius, y))).getPoints(steps).map((point) => [Math.max(0, point.x), point.y] as const)
}

// ---- 오박사: an old professor in a white coat, round glasses and a white moustache ----

/** The professor's head, its middle this high. Everything on the head is placed from its middle. */
export const PROFESSOR_HEAD_Y = 3.3

/**
 * The white coat hangs from the shoulders to the knees and is open in front, over a vest. It is a
 * little flatter front to back than it is wide, like the body under it.
 */
const COAT: Profile = [
  [1.06, 0.6],
  [1.04, 0.9],
  [1.06, 1.45],
  [0.98, 1.95],
  [0.78, 2.33],
  [0.5, 2.56],
]
const COAT_OPEN = (70 / 180) * Math.PI
const COAT_FROM = COAT_OPEN / 2
const COAT_TO = Math.PI * 2 - COAT_OPEN / 2
const COAT_DEPTH = 0.9
const onCoat = (radius: number, y: number, phi: number) => onLathe(radius + 0.01, y, phi).multiply(v(1, 1, COAT_DEPTH))

/** White tufts round the sides and the back of a bald head. */
const PROFESSOR_HAIR = puffs([
  [1.0, 0.16, -0.32, 0.36, 0.4, 0.42],
  [0.9, -0.22, -0.42, 0.3, 0.32, 0.36],
  [0.62, 0.12, -0.8, 0.4, 0.42, 0.34],
  [0, 0.06, -0.95, 0.52, 0.44, 0.3],
  [0, -0.32, -0.86, 0.42, 0.32, 0.28],
])

/** One leg of the glasses, from the rim round the side of the head to the ear. For the left side (+x). */
const TEMPLE = [v(0.58, 0.04, 0.94), v(0.84, 0.06, 0.72), v(1.04, 0.07, 0.42), v(1.12, 0.08, 0.12)]
const mirrored = (points: readonly Vector3[]) => points.map((point) => v(-point.x, point.y, point.z))

export const PROFESSOR = {
  shoe: rounded(ellipsoid(0.3, 0.18, 0.42), 0.06),
  leg: rounded(limb(0.27, 0.32, 1.1), 0.06),
  coat: {
    cloth: lathe(COAT, 30, COAT_FROM, COAT_TO - COAT_FROM).scale(1, 1, COAT_DEPTH),
    // Ink along the hem and the two front edges: a single sheet has no outline of its own.
    edges: mergeGeometries([
      line(
        Array.from({ length: 13 }, (_, i) => onCoat(COAT[0]![0], COAT[0]![1], COAT_FROM + ((COAT_TO - COAT_FROM) * i) / 12)),
        0.035,
      ),
      ...[COAT_FROM, COAT_TO].map((phi) =>
        line(
          COAT.map(([radius, y]) => onCoat(radius, y, phi)),
          0.035,
        ),
      ),
    ]),
  },
  hand: rounded(ellipsoid(0.17, 0.17, 0.17), 0.05),
  head: rounded(egg(1.1, 1.08, 0.92, 1.02)),
  ear: rounded(ellipsoid(0.2, 0.26, 0.14), 0.05),
  hair: rounded(PROFESSOR_HAIR, 0.06),
  /** The one hair left on top, curled, from its root on the crown. */
  curl: strand([v(0, 0, 0), v(0.06, 0.24, 0.03), v(0.22, 0.32, -0.01), v(0.3, 0.2, -0.05), v(0.2, 0.12, -0.05)], 0.045),
  eye: ellipsoid(0.1, 0.15, 0.06),
  shine: ellipsoid(0.04, 0.05, 0.03),
  brow: rounded(ellipsoid(0.2, 0.08, 0.08), 0.035),
  /** Round glasses: two rims, the bridge over the nose and the legs to the ears, all in ink. */
  rim: new TorusGeometry(0.23, 0.035, 8, 28),
  bridge: line([v(-0.15, 0.05, 1.1), v(0, 0.1, 1.13), v(0.15, 0.05, 1.1)], 0.03),
  temples: mergeGeometries([line(TEMPLE, 0.03), line(mirrored(TEMPLE), 0.03)]),
  nose: rounded(ellipsoid(0.16, 0.13, 0.12), 0.04),
  moustache: rounded(ellipsoid(0.27, 0.13, 0.12), 0.04),
  blush: ellipsoid(0.15, 0.08, 0.04),
  /** A pointer for showing the sky: a dark grip in the hand and a silver rod with a red tip. */
  grip: rounded(new CylinderGeometry(0.06, 0.06, 0.34, 10).translate(0, -0.08, 0), 0.03),
  pointer: rounded(new CylinderGeometry(0.03, 0.036, 1.5, 8).translate(0, -0.75, 0), 0.03),
  pointerTip: rounded(ellipsoid(0.08, 0.08, 0.08), 0.03),
  pointerLength: 1.52,
} as const

// ---- 박배우: a woman hugging a very large, very heavy book ----

/** Her hips, which her upper body leans and sways about, and the middle of her head. */
export const READER_HIPS = 1.1
export const READER_HEAD_Y = 3.32

/** A dress whose skirt flares to just above the knees, closed underneath. */
const SKIRT: Profile = [
  [0, 0.55],
  [0.98, 0.55],
  [1.0, 0.62],
  [0.88, 0.98],
  [0.72, 1.38],
  [0.64, 1.6],
  [0, 1.6],
]

/**
 * Long straight hair, as a profile round the head from below the chin to the crown, its middle at
 * the middle of the head. Above `BANGS` it goes all the way round; below, it leaves the face open
 * between `FACE` to either side of straight ahead.
 */
const HAIR = smoothed(
  [
    [0.92, -1.2],
    [1.1, -0.6],
    [1.17, -0.05],
    [1.14, 0.45],
    [0.95, 0.85],
    [0.55, 1.1],
    [0, 1.18],
  ],
  36,
)
const BANGS = HAIR.findIndex(([, y]) => y >= 0.45)
const FACE = 0.97

/** The book, held upright against her chest, its cover facing out: wide, tall and thick. */
export const BOOK = { width: 1.6, height: 1.25, depth: 0.55 } as const
const COVER = 0.07

export const READER = {
  shoe: rounded(ellipsoid(0.24, 0.15, 0.36), 0.05),
  leg: rounded(limb(0.2, 0.42), 0.05),
  skirt: rounded(lathe(SKIRT, 30), 0.06),
  bodice: rounded(egg(0.78, 0.95, 0.7, 0.68)),
  collar: rounded(ellipsoid(0.24, 0.13, 0.07), 0.04),
  arm: rounded(limb(0.18, 0.62), 0.05),
  hand: rounded(ellipsoid(0.15, 0.15, 0.15), 0.04),
  /** Where the hand is, below the shoulder. */
  reach: 0.92,
  head: rounded(egg(1.06, 1.05, 0.9, 1.0)),
  // The two overlap by one step, so no seam shows between them.
  hairTop: rounded(lathe(HAIR.slice(BANGS - 1), 30), 0.06),
  hairSides: rounded(lathe(HAIR.slice(0, BANGS + 1), 30, FACE, Math.PI * 2 - FACE * 2), 0.06),
  bun: rounded(ellipsoid(0.42, 0.38, 0.42), 0.06),
  pencil: rounded(new CylinderGeometry(0.055, 0.055, 1.0, 6), 0.03),
  pencilTip: rounded(new CylinderGeometry(0.01, 0.055, 0.16, 6).translate(0, -0.58, 0), 0.03),
  eraser: rounded(new CylinderGeometry(0.058, 0.058, 0.12, 10).translate(0, 0.56, 0), 0.03),
  eye: ellipsoid(0.11, 0.17, 0.06),
  brow: ellipsoid(0.12, 0.025, 0.03),
  shine: ellipsoid(0.042, 0.055, 0.03),
  /** A small open mouth: she is puffing a little. */
  mouth: new CircleGeometry(0.09, 16, Math.PI, Math.PI),
  blush: ellipsoid(0.15, 0.08, 0.04),
  /** A drop of sweat, pointed at the top. */
  sweat: rounded(mergeGeometries([ellipsoid(0.09, 0.09, 0.06, 12), new CylinderGeometry(0, 0.088, 0.16, 12).scale(1, 1, 0.66).translate(0, 0.1, 0)]), 0.03),
  book: {
    cover: angular(new RoundedBoxGeometry(BOOK.width, BOOK.height, COVER, 2, 0.03), 0.04),
    coverZ: BOOK.depth / 2 - COVER / 2,
    spine: angular(new RoundedBoxGeometry(0.1, BOOK.height, BOOK.depth, 2, 0.04), 0.04),
    pages: angular(new RoundedBoxGeometry(BOOK.width - 0.12, BOOK.height - 0.1, BOOK.depth - COVER * 2 + 0.02, 2, 0.03), 0.03),
    emblem: angular(star(0.24, 0.04), 0.03),
    title: angular(new RoundedBoxGeometry(0.8, 0.08, 0.03, 1, 0.01), 0.025),
    band: angular(new RoundedBoxGeometry(0.13, 0.07, BOOK.depth + 0.03, 1, 0.02), 0.025),
  },
} as const

// ---- 윤쿼카: a smiling quokka, the museum's guide, flag held up high ----

export const QUOKKA_HEAD_Y = 3.25

/**
 * The snout, from the middle of the head: short and pale, pointing forward from the lower half of
 * a face that is wider at the cheeks than at the top. The grin is drawn on its surface.
 */
export const SNOUT = { y: -0.3, z: 0.74, rx: 0.36, ry: 0.3, rz: 0.4 } as const
const onSnout = (x: number, y: number) =>
  v(x, y, SNOUT.z + SNOUT.rz * Math.sqrt(Math.max(0, 1 - (x / SNOUT.rx) ** 2 - ((y - SNOUT.y) / SNOUT.ry) ** 2)) + 0.012)

/** The grin: wide and shallow, its corners turned up, as if the quokka could not stop smiling. */
const GRIN = Array.from({ length: 11 }, (_, i) => {
  const x = -0.21 + (0.42 * i) / 10
  return onSnout(x, -0.4 + 0.1 * Math.abs(x / 0.21) ** 2.2)
})

/** The tail, root to tip: a thin, nearly bare one that tapers to a point, as a quokka's does. */
const QUOKKA_TAIL: Profile = smoothed(
  [
    [0, -1.55],
    [0.05, -1.42],
    [0.09, -1.05],
    [0.14, -0.55],
    [0.19, -0.12],
    [0.17, 0.04],
    [0, 0.1],
  ],
  24,
)

export const QUOKKA = {
  /** Long hind feet, as a quokka has: it is a small kangaroo, not a bear. */
  foot: rounded(ellipsoid(0.24, 0.15, 0.72), 0.06),
  leg: rounded(limb(0.3, 0.25, 1.15), 0.06),
  /** Big haunches either side of a bottom-heavy body, the way kangaroos sit on theirs. */
  haunch: rounded(ellipsoid(0.42, 0.55, 0.62), 0.06),
  torso: rounded(egg(1.0, 1.1, 0.92, 0.88)),
  belly: rounded(ellipsoid(0.62, 0.8, 0.28), 0.04),
  /** Pointing back from its root and drooping to the ground. */
  tail: rounded(lathe(QUOKKA_TAIL, 16).rotateX(Math.PI / 2), 0.045),
  arm: rounded(limb(0.21, 0.46), 0.06),
  paw: rounded(ellipsoid(0.19, 0.17, 0.19), 0.05),
  /** A head narrower at the top, and round full cheeks that push the eyes up into a smile. */
  head: rounded(egg(1.08, 0.86, 1.02, 1.0)),
  cheek: rounded(ellipsoid(0.6, 0.48, 0.55), 0.06),
  /** Small round ears set high on the head, a little taller than wide. */
  ear: rounded(ellipsoid(0.19, 0.24, 0.1), 0.05),
  earInside: ellipsoid(0.1, 0.15, 0.04),
  snout: rounded(ellipsoid(SNOUT.rx, SNOUT.ry, SNOUT.rz), 0.04),
  /** A paler patch under the mouth: the only pale part of the face. */
  chin: ellipsoid(0.2, 0.11, 0.16),
  nose: ellipsoid(0.16, 0.11, 0.09),
  philtrum: line([onSnout(0, -0.22), onSnout(0, -0.31), onSnout(0, -0.4)], 0.02),
  grin: line(GRIN, 0.022),
  eye: ellipsoid(0.1, 0.14, 0.07),
  shine: ellipsoid(0.042, 0.05, 0.03),
  shineSmall: ellipsoid(0.02, 0.02, 0.02),
  blush: ellipsoid(0.17, 0.1, 0.04),
  petal: rounded(ellipsoid(0.08, 0.11, 0.035), 0.025),
  flowerMiddle: rounded(ellipsoid(0.06, 0.06, 0.04), 0.02),
  /** A neckerchief: a band round the neck, and a flap in front pointing down. */
  neckerchief: rounded(new TorusGeometry(0.62, 0.11, 8, 30).rotateX(Math.PI / 2).scale(1, 1, 0.95), 0.04),
  flap: angular(
    plate(
      [
        [-0.32, 0],
        [0.32, 0],
        [0, -0.42],
      ],
      0.06,
    ),
    0.04,
  ),
  badge: angular(new RoundedBoxGeometry(0.32, 0.2, 0.05, 2, 0.03), 0.03),
  /** The guide's flag: a pole held in the paw, a pennant near its top pointing away from the head. */
  pole: rounded(new CylinderGeometry(0.04, 0.04, 2.4, 8).translate(0, 0.8, 0), 0.03),
  poleTop: rounded(ellipsoid(0.09, 0.09, 0.09), 0.03),
  poleLength: 2.0,
  pennant: angular(
    plate(
      [
        [0, 1.33],
        [0, 1.95],
        [-0.95, 1.64],
      ],
      0.04,
    ),
    0.035,
  ),
  pennantStar: angular(star(0.13, 0.03), 0.025),
} as const
