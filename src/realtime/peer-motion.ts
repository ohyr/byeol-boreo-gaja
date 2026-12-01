import type { Pace, Vec3 } from './protocol'

export interface PeerMotion {
  /** Centre of the capsule, as last reported. */
  p: Vec3
  /** Heading, radians. */
  r: number
  m: Pace
}

/**
 * Where everybody else is. Kept outside React, like the player's own position: it changes many
 * times a second and the scene reads it every frame.
 */
export const peerMotion = new Map<string, PeerMotion>()
