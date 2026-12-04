// A one-off turn of the third-person camera asked for from outside the scene: after planting a
// flag, the camera swings round to it, so the flag does not seem to have vanished somewhere
// behind the player.

export interface CameraAim {
  /** The ground point to look toward. */
  x: number
  z: number
  /** Camera pitch to end at; low values look up at tall things. */
  pitch: number
}

let pending: CameraAim | null = null

export function aimCamera(aim: CameraAim): void {
  pending = aim
}

/** The aim asked for since the last call, once. */
export function takeCameraAim(): CameraAim | null {
  const aim = pending
  pending = null
  return aim
}

/** Camera yaw that looks from `from` toward `to`; yaw 0 looks down -Z, as in <Player>. */
export function yawToward(from: { x: number; z: number }, to: { x: number; z: number }): number {
  return Math.atan2(-(to.x - from.x), -(to.z - from.z))
}
