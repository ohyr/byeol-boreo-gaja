// Where things stand on the moon. The places are those of the 2022 scene; the ground under them
// is new (`terrain.ts`), so every height is asked of it.

import type { FigureSpot } from '@/scenes/figures/figure-spot'
import { PILOT_FIGURE, PILOT_SCALE } from '@/scenes/shared/pilot'
import type { Vec3 } from '@/scenes/shared/placement'
import { SHUTTLE_URL, type ShuttleSpot } from '@/scenes/shared/shuttle-spot'
import { groundAt, RABBIT_SPOT, SHIP_PAD } from './terrain'

/** The moon scene is built about 1.5 times larger than the town, so the player is too. */
export const MOON_PLAYER_SCALE = 1.5
/** Lunar gravity is a sixth of Earth's; a little more than that keeps jumps playable. */
export const MOON_GRAVITY = 0.3

/** The dust of the ground: its colour, and the grain of its surface. */
export const DUST_TEXTURES = { color: '/textures/moon/dust-color.webp', normal: '/textures/moon/dust-normal.webp' } as const
/** The one boulder that all the rocks are copies of. */
export const ROCK_URL = '/models/moon/rock.glb'

/** Something standing on the ground at a point. */
const on = (x: number, z: number): Vec3 => [x, groundAt(x, z), z]

/** The moon rabbit, built in code (`figures/MoonRabbit.tsx`): about 21 tall, its mortar in front of it. */
export const RABBIT: FigureSpot = { figure: 'moon-rabbit', position: on(RABBIT_SPOT.x, RABBIT_SPOT.z), facingDeg: 0, scale: 3.6 }
/**
 * The ship that brought the player, and its pilot waiting to fly back. Both are the town's.
 * The ship stands where the 2022 one stood, as long (101 units) and pointing the same way, on a
 * pad of level ground.
 */
export const SHIP: ShuttleSpot = { position: on(SHIP_PAD.x, SHIP_PAD.z), facingDeg: 140, scale: 2.73 }
/** The pilot stands on the ground beside the ship, looking toward where the player lands. */
export const PILOT: FigureSpot = { figure: PILOT_FIGURE, position: on(94.2, 9.8), facingDeg: 260, scale: PILOT_SCALE * MOON_PLAYER_SCALE }

/** Off to the side of the rabbit, so the player does not stand in front of it in the first view. */
export const MOON_SPAWN: Vec3 = [12, 2, 0]
/**
 * The camera starts looking almost level rather than down, as in the town: the rabbit and the
 * flags behind it are tall, and from higher up the flags were only poles with their tops cut off.
 */
export const MOON_CAMERA_PITCH = 0.1
/** Pitch the camera swings to when it turns to show a flag: low enough to take in the cloth and the name over it. */
export const FLAG_VIEW_PITCH = 0.02

/** The team's logo, printed on every flag. */
export const FLAG_CLOTH_IMAGE = '/images/logo.webp'
/** How far the top of a flagpole is above the ground it stands on. */
export const FLAG_HEIGHT = 40
/** Three rows of ten behind the rabbit. */
export const MAX_FLAGS_SHOWN = 30

/** Ground position of the nth flag, newest first: rows of ten, left to right, each row further back. */
export function flagSlot(index: number): { x: number; z: number } {
  return { x: 15 * (index % 10) - 75, z: -37 - 10 * Math.floor(index / 10) }
}

export const MOON_MODEL_URLS: readonly string[] = [ROCK_URL, SHUTTLE_URL]
