import { Vector3 } from 'three'
import { exposeDebug } from '@/lib/debug'
import type { PlayerPace } from '@/scenes/shared/player-config'
import { WORLD_SPAWN } from './world-data'

/**
 * Where the player is right now. Written by the player every frame and read by things that follow
 * it (shadow light, NPC proximity). Kept outside React because it changes 60 times a second.
 */
export const playerPosition = new Vector3(...WORLD_SPAWN)

/** Which way the player's avatar faces and how fast it is going, for showing it to other people. */
export const playerMotion: { facing: number; pace: PlayerPace } = { facing: Math.PI, pace: 0 }

export function trackPlayerMotion(facing: number, pace: PlayerPace): void {
  playerMotion.facing = facing
  playerMotion.pace = pace
}

exposeDebug('playerPosition', playerPosition)
