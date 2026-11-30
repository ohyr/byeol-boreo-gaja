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
