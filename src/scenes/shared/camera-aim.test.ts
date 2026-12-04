import { describe, expect, it } from 'vitest'
import { aimCamera, takeCameraAim, yawToward } from './camera-aim'

describe('yawToward', () => {
  it('uses the camera convention: 0 looks down -Z, a quarter turn looks down -X', () => {
    expect(yawToward({ x: 0, z: 0 }, { x: 0, z: -10 })).toBeCloseTo(0)
    expect(yawToward({ x: 0, z: 0 }, { x: -10, z: 0 })).toBeCloseTo(Math.PI / 2)
    // Straight behind: π and -π are the same direction.
    expect(Math.abs(yawToward({ x: 5, z: 5 }, { x: 5, z: 15 }))).toBeCloseTo(Math.PI)
  })
})

describe('aimCamera', () => {
  it('is taken once', () => {
    aimCamera({ x: 1, z: 2, pitch: 0 })
    expect(takeCameraAim()).toEqual({ x: 1, z: 2, pitch: 0 })
    expect(takeCameraAim()).toBeNull()
  })
})
