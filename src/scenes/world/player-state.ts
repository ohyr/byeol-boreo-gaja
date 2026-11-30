import { Vector3 } from 'three'
import { PLAYER } from './world-data'

/**
 * Where the player is right now. Written by the player every frame and read by things that follow
 * it (shadow light, NPC proximity). Kept outside React because it changes 60 times a second.
 */
export const playerPosition = new Vector3(...PLAYER.spawn)

declare global {
  interface Window {
    /** Development-only handle for poking at the scene from the console or a browser test. */
    __byeol?: { playerPosition: Vector3 }
  }
}

if (import.meta.env.DEV && typeof window !== 'undefined') window.__byeol = { playerPosition }
