// Where things stand on the moon. Positions, rotations and scales are those of the 2022 scene.

import type { CharacterSpot } from '@/scenes/shared/Character'
import { PILOT_SCALE, PILOT_URL } from '@/scenes/shared/pilot'
import type { Placement, Vec3 } from '@/scenes/shared/placement'
import { SHUTTLE_URL, type ShuttleSpot } from '@/scenes/shared/shuttle-spot'

/** The moon scene is built about 1.5 times larger than the town, so the player is too. */
export const MOON_PLAYER_SCALE = 1.5
/** Lunar gravity is a sixth of Earth's; a little more than that keeps jumps playable. */
export const MOON_GRAVITY = 0.3

export const MOON_GROUND: Placement = { url: '/models/moon/ground.glb', position: [0, -5, 0], rotationDeg: [0, -2, 0] }
export const RABBIT: Placement = { url: '/models/moon/rabbit.glb', position: [0, -7, -25] }
/**
 * The ship that brought the player, and its pilot waiting to fly back. Both are the town's models.
 * The ship stands where the 2022 one stood, as long (101 units) and pointing the same way; the
 * ground under its wheels is at this height, give or take a tenth.
 */
export const SHIP: ShuttleSpot = { position: [117.74, -5.35, 18.17], facingDeg: 140, scale: 2.73 }
/** The pilot stands on the ground beside the ship, looking toward where the player lands. */
export const PILOT: CharacterSpot = { url: PILOT_URL, position: [94.2, -5.42, 9.8], facingDeg: 260, scale: PILOT_SCALE * MOON_PLAYER_SCALE }

export const MOON_SPAWN: Vec3 = [0, 2, 0]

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

export const MOON_MODEL_URLS: readonly string[] = [MOON_GROUND.url, RABBIT.url, SHUTTLE_URL, PILOT.url]
