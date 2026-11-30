export type Vec3 = [x: number, y: number, z: number]

/** Where a model goes. Rotations are in degrees with A-Frame's Euler order (YXZ), as in the 2022 scenes. */
export interface Placement {
  /** Absolute URL of the model. */
  url: string
  position: Vec3
  rotationDeg?: Vec3
  scale?: number
}
