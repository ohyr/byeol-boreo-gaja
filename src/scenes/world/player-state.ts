import { Vector3 } from 'three'
import { exposeDebug } from '@/lib/debug'
import { WORLD_SPAWN } from './world-data'

/**
 * Where the player is right now. Written by the player every frame and read by things that follow
 * it (shadow light, NPC proximity). Kept outside React because it changes 60 times a second.
 */
export const playerPosition = new Vector3(...WORLD_SPAWN)

exposeDebug('playerPosition', playerPosition)
