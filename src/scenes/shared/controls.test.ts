import { describe, expect, it } from 'vitest'
import {
  angleDelta,
  combineIntent,
  intentToWorld,
  isRunning,
  JUMP_BUFFER_MS,
  moveIntent,
  pinchDistance,
  STICK_DEAD_ZONE,
  stickIntent,
  wantsJump,
  wantsRun,
} from './controls'

const keys = (...codes: string[]) => new Set(codes)

describe('moveIntent', () => {
  it('is zero with nothing pressed', () => {
    expect(moveIntent(keys())).toEqual({ x: 0, z: 0 })
  })

  it('treats WASD and the arrow keys the same', () => {
    expect(moveIntent(keys('KeyW'))).toEqual(moveIntent(keys('ArrowUp')))
    expect(moveIntent(keys('KeyA'))).toEqual({ x: -1, z: 0 })
    expect(moveIntent(keys('ArrowRight'))).toEqual({ x: 1, z: 0 })
    expect(moveIntent(keys('KeyS'))).toEqual({ x: 0, z: -1 })
  })

  it('cancels opposite keys', () => {
    expect(moveIntent(keys('KeyW', 'KeyS', 'KeyA', 'ArrowRight'))).toEqual({ x: 0, z: 0 })
  })

  it('does not move faster diagonally', () => {
    const { x, z } = moveIntent(keys('KeyW', 'KeyD'))
    expect(Math.hypot(x, z)).toBeCloseTo(1)
  })
})

describe('isRunning', () => {
  it('needs a shift key', () => {
    expect(isRunning(keys('KeyW'))).toBe(false)
    expect(isRunning(keys('KeyW', 'ShiftRight'))).toBe(true)
  })
})

describe('intentToWorld', () => {
  const forward = { x: 0, z: 1 }
  const right = { x: 1, z: 0 }

  it('walks down -Z when the camera has not been turned', () => {
    const direction = intentToWorld(forward, 0)
    expect(direction.x).toBeCloseTo(0)
    expect(direction.z).toBeCloseTo(-1)
  })

  it('puts "right" on +X at yaw 0', () => {
    const direction = intentToWorld(right, 0)
    expect(direction.x).toBeCloseTo(1)
    expect(direction.z).toBeCloseTo(0)
  })

  it('follows the camera: a quarter turn left makes forward point down -X', () => {
    const direction = intentToWorld(forward, Math.PI / 2)
    expect(direction.x).toBeCloseTo(-1)
    expect(direction.z).toBeCloseTo(0)
  })

  it('keeps the length of the intent', () => {
    const intent = moveIntent(keys('KeyW', 'KeyD'))
    const direction = intentToWorld(intent, 1.234)
    expect(Math.hypot(direction.x, direction.z)).toBeCloseTo(1)
  })
})

describe('angleDelta', () => {
  it('takes the short way round', () => {
    expect(angleDelta(0.1, -0.1)).toBeCloseTo(-0.2)
    expect(angleDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2)
    expect(angleDelta(-Math.PI + 0.1, Math.PI - 0.1)).toBeCloseTo(-0.2)
  })
})

describe('stickIntent', () => {
  it('ignores a resting thumb', () => {
    expect(stickIntent(0, 0, 50)).toEqual({ x: 0, z: 0 })
    expect(stickIntent(50 * STICK_DEAD_ZONE * 0.9, 0, 50)).toEqual({ x: 0, z: 0 })
  })

  it('maps up on the screen to forward and right to right', () => {
    const up = stickIntent(0, -25, 50)
    expect(up.x).toBeCloseTo(0)
    expect(up.z).toBeCloseTo(0.5)
    const right = stickIntent(50, 0, 50)
    expect(right.x).toBeCloseTo(1)
    expect(right.z).toBeCloseTo(0)
  })

  it('never exceeds full tilt, however far the finger travels', () => {
    const intent = stickIntent(300, -400, 50)
    expect(Math.hypot(intent.x, intent.z)).toBeCloseTo(1)
    expect(intent.x).toBeCloseTo(0.6)
    expect(intent.z).toBeCloseTo(0.8)
  })

  it('is safe with a stick of no size', () => {
    expect(stickIntent(10, 10, 0)).toEqual({ x: 0, z: 0 })
  })
})

describe('pinchDistance', () => {
  it('brings the camera closer as the fingers spread, and back as they close', () => {
    expect(pinchDistance(20, 100, 200)).toBe(10)
    expect(pinchDistance(20, 100, 50)).toBe(40)
    expect(pinchDistance(20, 100, 100)).toBe(20)
  })

  it('ignores a pinch with no gap to measure', () => {
    expect(pinchDistance(20, 0, 100)).toBe(20)
    expect(pinchDistance(20, 100, 0)).toBe(20)
  })
})

describe('combineIntent', () => {
  it('prefers the stick while it is pushed', () => {
    expect(combineIntent({ x: 1, z: 0 }, { x: 0, z: 0.5 })).toEqual({ x: 0, z: 0.5 })
  })

  it('falls back to the keys when the stick is at rest', () => {
    expect(combineIntent({ x: 1, z: 0 }, { x: 0, z: 0 })).toEqual({ x: 1, z: 0 })
  })
})

describe('wantsRun', () => {
  const still = { x: 0, z: 0 }

  it('walks on a held key and runs with Shift', () => {
    expect(wantsRun(keys('KeyW'), still)).toBe(false)
    expect(wantsRun(keys('KeyW', 'KeyD'), still)).toBe(false)
    expect(wantsRun(keys('KeyW', 'ShiftLeft'), still)).toBe(true)
  })

  it('runs when the stick is pushed nearly all the way, walks below that', () => {
    expect(wantsRun(keys(), { x: 0, z: 0.6 })).toBe(false)
    expect(wantsRun(keys(), { x: 0.7, z: 0.7 })).toBe(true)
  })
})

describe('wantsJump', () => {
  it('jumps while jump is held', () => {
    expect(wantsJump(true, Number.NEGATIVE_INFINITY, 1000)).toBe(true)
  })

  it('remembers a press for a moment after it is let go', () => {
    expect(wantsJump(false, 1000, 1000 + JUMP_BUFFER_MS)).toBe(true)
    expect(wantsJump(false, 1000, 1001 + JUMP_BUFFER_MS)).toBe(false)
    expect(wantsJump(false, Number.NEGATIVE_INFINITY, 1000)).toBe(false)
  })
})
