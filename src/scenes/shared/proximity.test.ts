import { describe, expect, it } from 'vitest'
import { nearestPoint, type ProximityPoint } from './proximity'

const points: ProximityPoint[] = [
  { id: 'door', x: 0, z: 50, radius: 5 },
  { id: 'lift', x: -35, z: 35, radius: 7 },
  { id: 'near-door', x: 3, z: 50, radius: 5 },
]

describe('nearestPoint', () => {
  it('is null away from everything', () => {
    expect(nearestPoint(points, 0, 0)).toBeNull()
  })

  it('finds the point the player is standing in', () => {
    expect(nearestPoint(points, -33, 31)).toBe('lift')
  })

  it('respects each radius', () => {
    expect(nearestPoint(points, -35, 27.9)).toBeNull()
    expect(nearestPoint(points, -35, 28.1)).toBe('lift')
  })

  it('picks the nearer of two overlapping points', () => {
    expect(nearestPoint(points, 0.5, 49)).toBe('door')
    expect(nearestPoint(points, 2.5, 49)).toBe('near-door')
  })
})
