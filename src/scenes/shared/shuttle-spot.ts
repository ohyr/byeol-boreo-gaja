import type { Vec3 } from './placement'

/** NASA's shuttle orbiter, in metres: nose toward +z, belly on its origin. The town and the moon share it. */
export const SHUTTLE_URL = '/models/world/spaceship.glb'

/** Where a shuttle is parked. */
export interface ShuttleSpot {
  /** The ground under the middle of the ship. */
  position: Vec3
  /** Which way its nose points: 0 is toward +z, 90 toward +x. */
  facingDeg: number
  /** Scene units per metre. The ship is 37.2 m long and 26.4 m from wing tip to wing tip. */
  scale: number
}

/** A point on the ground as the ship sees it, in metres from its middle: [to its right, toward its nose]. */
export function fromShip(spot: ShuttleSpot, x: number, z: number): [right: number, ahead: number] {
  const angle = (spot.facingDeg * Math.PI) / 180
  const dx = x - spot.position[0]
  const dz = z - spot.position[2]
  return [(dx * Math.cos(angle) - dz * Math.sin(angle)) / spot.scale, (dx * Math.sin(angle) + dz * Math.cos(angle)) / spot.scale]
}
