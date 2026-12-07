/**
 * Tuning of the player character at scale 1, the size it has in the main world (about 5.4 units
 * tall next to 7.7-unit NPCs). Scenes built at another scale pass `scale` to <Player>, which
 * multiplies every length here.
 */
export const PLAYER = {
  capsuleRadius: 1.2,
  capsuleHalfHeight: 1.5,
  walkSpeed: 16,
  runSpeed: 30,
  jumpSpeed: 21,
  gravity: -58,
  /** Fastest fall, so a long drop cannot outrun collision checks. */
  terminalSpeed: 90,
  /** Curbs and stairs up to this height are climbed without jumping. */
  stepHeight: 1.3,
  /** Falling this far below the spawn point puts the player back on it. */
  fallLimit: 45,
  camera: { height: 1.8, distance: 17, minDistance: 4.5, maxDistance: 36, pitch: 0.3, minPitch: -0.12, maxPitch: 1.25 },
} as const

/** From the centre of the capsule down to the soles of the feet, at scale 1. */
export const PLAYER_FEET_OFFSET = PLAYER.capsuleHalfHeight + PLAYER.capsuleRadius

/** 0 standing, 1 walking, 2 running. */
export type PlayerPace = 0 | 1 | 2

/** How the avatar's walk cycle is driven for each pace (see AvatarMotion.speed). */
export const PACE_STRIDE: Record<PlayerPace, number> = { 0: 0, 1: 1, 2: 1.8 }

/**
 * Over another visitor's head: the centre of their name tag above the feet (clear of any hat),
 * and its height. A chat bubble sits on top of it; the player's own, which has no tag, just below.
 */
export const NAME_TAG = { height: 6.8, size: 1 } as const
