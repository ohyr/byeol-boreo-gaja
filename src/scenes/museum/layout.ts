// Where things stand in the museum. Positions, rotations and scales are those of the 2022 scenes,
// read from the running original (degrees, A-Frame's YXZ order).

import type { TelescopeId } from '@/data/telescopes'
import type { Placement, Vec3 } from '@/scenes/shared/placement'

const model = (file: string) => `/models/museum/${file}`

/** The museum is built at a smaller scale than the town, so the player is shrunk to match. */
export const MUSEUM_PLAYER_SCALE = 0.5

// --- first floor: the telescope hall, a round platform under the stars

export const HALL_RADIUS = 53

export interface Exhibit {
  id: TelescopeId
  model: Placement
  /** Name plate standing on the floor next to the telescope. */
  plate: { position: Vec3; width: number }
}

export const EXHIBITS: readonly Exhibit[] = [
  { id: 'hubble', model: { url: model('hubble.glb'), position: [0, 5, -33] }, plate: { position: [6.2, 1, -28], width: 3 } },
  { id: 'jwst', model: { url: model('jwst.glb'), position: [0, 5, 20], scale: 0.5 }, plate: { position: [6, 1, 22], width: 3.5 } },
  // Chandra and Spitzer are NASA's own models now, with their origin in their middle. They hang where
  // the 2022 ones hung, halfway between their rope barriers, the same size and the same way round:
  // Chandra's mirror end toward the door, Spitzer lying down with its solar panel toward the aisle.
  {
    id: 'chandra',
    model: { url: model('chandra.glb'), position: [25.14, 5.7, -10], rotationDeg: [0, 90, 0], scale: 0.45 },
    plate: { position: [30, 1, -7], width: 3 },
  },
  {
    id: 'spitzer',
    model: { url: model('spitzer.glb'), position: [25.14, 5, 10], rotationDeg: [0, 90, -90], scale: 1.6 },
    plate: { position: [30, 1, 12], width: 3 },
  },
  {
    id: 'fermi',
    model: { url: model('fermi.glb'), position: [-25, 5, -10], rotationDeg: [90, 90, 0], scale: 0.8 },
    plate: { position: [-21.5, 1, -7], width: 3.5 },
  },
  { id: 'kepler', model: { url: model('kepler.glb'), position: [-25, 5, 10] }, plate: { position: [-20, 1, 12], width: 3 } },
]

/**
 * Rope barriers, one on each side of every telescope, where the 2022 ones stood. Each runs front
 * to back (along z); the position is its middle, on the floor.
 */
export const FENCES: readonly Vec3[] = [
  [35.14, 0, -10],
  [15.14, 0, -10],
  [10.14, 0, -30],
  [-9.86, 0, -30],
  [-14.86, 0, -10],
  [-34.86, 0, -10],
  [35.14, 0, 10],
  [15.14, 0, 10],
  [10.14, 0, 20],
  [-9.86, 0, 20],
  [-14.86, 0, 10],
  [-34.86, 0, 10],
]

/** Where a lift stands (the middle of its floor) and which way its doors face: 0 is toward +z. */
export interface LiftSpot {
  position: Vec3
  facingDeg: number
}

export const HALL_ELEVATOR: LiftSpot = { position: [-35, 0, 35], facingDeg: 140 }

/** The way out, on the rim of the platform. */
export const HALL_DOOR: Vec3 = [0, 0, 50]
export const EXIT_SIGN: Placement = { url: model('exit-sign.glb'), position: [0, 8.7, 49.4], rotationDeg: [0, 180, 0], scale: 0.9 }

/** Arriving from the town: just inside the door, looking at the hall. */
export const HALL_SPAWN: Vec3 = [0, 3, 40]
/** Arriving by lift from the gallery: next to the lift, looking at the middle of the hall. */
export const HALL_LIFT_SPAWN: Vec3 = [-29, 3, 29]
export const HALL_LIFT_YAW = -Math.PI / 4

// --- second floor: the picture gallery

/**
 * A lift at each end, doors towards the middle. The 2022 gallery only had the second one, so a
 * visitor who came up by lift stood at the other end of the hall with no lift in sight. The first is
 * the one they step out of; either takes them back down.
 */
export const GALLERY_ELEVATORS: readonly LiftSpot[] = [
  { position: [0, 0, 55.4], facingDeg: 180 },
  { position: [0, 0, -55.4], facingDeg: 0 },
]

/** Just out of the first lift, facing the pictures, far enough from it that the camera fits in between. */
export const GALLERY_SPAWN: Vec3 = [0, 4, 45]
/** Back from the scene behind the picture of Rubin's galaxy: in front of that picture. */
export const GALLERY_PORTAL_SPAWN: Vec3 = [-23, 4, -7]

export interface Hanging {
  /** Picture id in the gallery data. */
  id: string
  position: Vec3
  /** The box the picture has to fit in, as the original hung it. */
  box: readonly [width: number, height: number]
  /** Height of the caption under it. */
  captionY: number
}

// Every picture faces +Z, towards where the visitor comes in.
export const HANGINGS: readonly Hanging[] = [
  { id: 'eagle-nebula', position: [-8.3, 5, 40], box: [8, 5], captionY: 1.5 },
  { id: 'sdss-j1531', position: [8.3, 5, 40], box: [5.2, 3.5], captionY: 1.8 },
  { id: 'fishhead-nebula', position: [8.5, 5, 7], box: [5.2, 3.5], captionY: 2 },
  { id: 'horsehead-nebula', position: [-8.4, 5.3, 7], box: [4, 5], captionY: 2 },
  { id: 'bubble-nebula', position: [-23.1, 5.5, 16], box: [7, 4], captionY: 2 },
  { id: 'm82', position: [23.1, 5, 16], box: [5, 3.5], captionY: 2 },
  { id: 'arp-273', position: [8.4, 5, -27], box: [8, 4], captionY: 2 },
  { id: 'ring-nebula', position: [-8.4, 5, -27], box: [8, 4], captionY: 2 },
  { id: 'rubin-galaxy', position: [-23, 5, -15.6], box: [6, 4], captionY: 2 },
  { id: 'v838-mon', position: [23, 5, -15.6], box: [4, 4], captionY: 2 },
]

// --- behind the picture of Rubin's galaxy

export const GALAXY_URL = model('galaxy.glb')
export const SPACE_SHIP_URL = model('lodos.glb')

export const MUSEUM_MODEL_URLS: readonly string[] = [
  ...new Set([...EXHIBITS.map((exhibit) => exhibit.model.url), EXIT_SIGN.url]),
]
