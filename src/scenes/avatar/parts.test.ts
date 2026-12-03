import { Box3, BoxGeometry, SphereGeometry, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { grown, SHAPES, shadeOf, stretched } from './parts'

const sizeOf = (geometry: Parameters<typeof grown>[0]) => {
  geometry.computeBoundingBox()
  return (geometry.boundingBox ?? new Box3()).getSize(new Vector3())
}

describe('outline shapes', () => {
  it('grows a round shape by the line width all the way around', () => {
    const size = sizeOf(grown(new SphereGeometry(1, 24, 16), 0.1))
    expect(size.x).toBeCloseTo(2.2, 2)
    expect(size.y).toBeCloseTo(2.2, 2)
    expect(size.z).toBeCloseTo(2.2, 2)
  })

  it('stretches a flat shape by the line width on every side, thin sides included', () => {
    const size = sizeOf(stretched(new BoxGeometry(2, 1, 0.1), 0.05))
    expect(size.x).toBeCloseTo(2.1)
    expect(size.y).toBeCloseTo(1.1)
    expect(size.z).toBeCloseTo(0.2)
  })

  it('gives every outlined part a hull larger than the part', () => {
    const outlined = [SHAPES.head, SHAPES.torso, SHAPES.arm, SHAPES.leg, SHAPES.scarf, SHAPES.knot, ...SHAPES.tail, SHAPES.crown]
    for (const { fill, hull } of outlined) {
      const inner = sizeOf(fill)
      const outer = sizeOf(hull)
      expect(outer.x).toBeGreaterThan(inner.x)
      expect(outer.y).toBeGreaterThan(inner.y)
      expect(outer.z).toBeGreaterThan(inner.z)
    }
  })
})

describe('shadeOf', () => {
  it('gives a darker tone of the same colour', () => {
    expect(shadeOf('#ffffff')).toMatch(/^#[0-9a-f]{6}$/)
    expect(parseInt(shadeOf('#ffd84a').slice(1, 3), 16)).toBeLessThan(0xff)
    expect(shadeOf('#000000')).toBe('#000000')
  })
})
