import { Group, LatheGeometry, Mesh, MeshStandardMaterial, SphereGeometry, Vector2, type Object3D } from 'three'
import type { Vec3 } from '@/scenes/shared/placement'

// The moon rabbit's mortar and pestle for pounding rice cakes, built in code in the rabbit's own
// units (it is about 21 tall, faces +z and stands on its origin). The rabbit's right arm is turned
// forward by the asset script so its paw is over the mortar; the pestle hangs from that paw and
// always points into the bowl, so every bob of the rabbit's squat pounds the dough.

/** The paw that holds the pestle. */
export const PESTLE_PAW = 'Character2_RightForeArm_017'
/** Where the mortar stands, from the rabbit's feet: in front of it and to its right, clear of its coat. */
export const MORTAR_SPOT: Vec3 = [-4.3, 0, 3.2]
/** How high the mortar's rim is. */
export const MORTAR_HEIGHT = 3.25
export const MORTAR_RADIUS = 2
/** The point in the bowl the pestle points at: the middle of the dough. */
export const PESTLE_AIM: Vec3 = [MORTAR_SPOT[0], 1.7, MORTAR_SPOT[2]]
/** The squat is a quick bob; slowed down, it is a steady pounding. */
export const POUNDING_PACE = 0.55

const WOOD = new MeshStandardMaterial({ color: '#6f4a2e', roughness: 0.85 })
const PALE_WOOD = new MeshStandardMaterial({ color: '#b88a5a', roughness: 0.75 })
const DOUGH = new MeshStandardMaterial({ color: '#f6f2e8', roughness: 0.55 })

const lathe = (points: [number, number][], segments: number) =>
  new LatheGeometry(
    points.map(([radius, y]) => new Vector2(radius, y)),
    segments,
  )

/**
 * A wooden mortar: a foot, a narrow waist and a deep bowl, hollowed out to a floor halfway up,
 * with a mound of white dough in it. Its origin is the middle of its foot.
 */
const MORTAR_BODY = lathe(
  [
    [0, 0],
    [1.9, 0],
    [1.85, 0.25],
    [1.35, 0.9],
    [1.4, 1.3],
    [1.95, 2.9],
    [MORTAR_RADIUS, 3.15],
    [1.85, MORTAR_HEIGHT],
    [1.6, 3.2],
    [1.45, 2.6],
    [1, 1.75],
    [0, 1.6],
  ],
  28,
)
const DOUGH_MOUND = new SphereGeometry(1.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, 1.6, 0)

export function mortar(): Object3D {
  return new Group().add(new Mesh(MORTAR_BODY, WOOD), new Mesh(DOUGH_MOUND, DOUGH))
}

/**
 * A pestle: a long handle that swells into a heavy, rounded head. Its origin is where the paw
 * grips it, and the head points along +z, so `lookAt` aims it.
 */
const PESTLE_BODY = lathe(
  [
    [0, -1.6],
    [0.3, -1.55],
    [0.3, 2.75],
    [0.62, 3.35],
    [0.62, 4.4],
    [0.45, 4.65],
    [0, 4.7],
  ],
  16,
).rotateX(Math.PI / 2)

export function pestle(): Object3D {
  return new Mesh(PESTLE_BODY, PALE_WOOD)
}
