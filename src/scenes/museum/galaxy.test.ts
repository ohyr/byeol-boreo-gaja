import { describe, expect, it } from 'vitest'
import { brightestStar, buildGalaxy, crowding, discColor, discFrame, discGlow, GIANT_SIZE, starNoise, trailingTurn } from './galaxy'

/**
 * A thin disc of `count` points, crowded towards the middle, tilted out of every axis plane and
 * moved away from the origin: the shape of the real model, small enough to reason about.
 */
function tiltedDisc(count: number) {
  const centre = [40, -25, 110] as const
  // Two directions in the plane and its normal, at right angles to each other.
  const u = [0.6, 0.64, 0.48] as const
  const v = [-0.8, 0.48, 0.36] as const
  const n = [0, -0.6, 0.8] as const
  const points = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const distance = 30 * starNoise(i, 11) ** 1.5
    const angle = starNoise(i, 12) * Math.PI * 2
    const height = (starNoise(i, 13) - 0.5) * 1.2
    const a = Math.cos(angle) * distance
    const b = Math.sin(angle) * distance
    for (let k = 0; k < 3; k++) points[i * 3 + k] = centre[k]! + u[k]! * a + v[k]! * b + n[k]! * height
  }
  return { points, centre, normal: n }
}

describe('starNoise', () => {
  it('is repeatable, stays in [0, 1) and differs between stars and series', () => {
    expect(starNoise(7, 1)).toBe(starNoise(7, 1))
    expect(starNoise(7, 1)).not.toBe(starNoise(8, 1))
    expect(starNoise(7, 1)).not.toBe(starNoise(7, 2))
    for (let i = 0; i < 500; i++) {
      expect(starNoise(i)).toBeGreaterThanOrEqual(0)
      expect(starNoise(i)).toBeLessThan(1)
    }
  })

  it('spreads evenly enough to pick a few stars in a hundred', () => {
    let low = 0
    for (let i = 0; i < 10_000; i++) if (starNoise(i, 1) < 0.035) low++
    expect(low).toBeGreaterThan(250)
    expect(low).toBeLessThan(450)
  })
})

describe('discFrame', () => {
  const disc = tiltedDisc(4000)
  const frame = discFrame(disc.points)

  it('finds the axis the disc is flat along, whichever way it points', () => {
    const alignment = Math.abs(frame.normal[0] * disc.normal[0] + frame.normal[1] * disc.normal[1] + frame.normal[2] * disc.normal[2])
    expect(alignment).toBeGreaterThan(0.999)
  })

  it('returns three unit directions at right angles', () => {
    const axes = [frame.across, frame.along, frame.normal]
    for (const a of axes) expect(Math.hypot(...a)).toBeCloseTo(1, 5)
    expect(frame.across[0] * frame.along[0] + frame.across[1] * frame.along[1] + frame.across[2] * frame.along[2]).toBeCloseTo(0, 4)
    expect(frame.across[0] * frame.normal[0] + frame.across[1] * frame.normal[1] + frame.across[2] * frame.normal[2]).toBeCloseTo(0, 4)
  })

  it('is a right-handed set, so the galaxy is turned and not mirrored', () => {
    const [a, n, l] = [frame.across, frame.normal, frame.along]
    const triple = a[0] * (n[1] * l[2] - n[2] * l[1]) + a[1] * (n[2] * l[0] - n[0] * l[2]) + a[2] * (n[0] * l[1] - n[1] * l[0])
    expect(triple).toBeCloseTo(1, 4)
  })

  it('puts the centre on the crowded middle', () => {
    expect(Math.hypot(frame.centre[0] - disc.centre[0], frame.centre[1] - disc.centre[1], frame.centre[2] - disc.centre[2])).toBeLessThan(1.5)
  })
})

describe('discColor', () => {
  it('runs from a warm core to blue arms', () => {
    const core = discColor(0)
    const rim = discColor(1.2)
    expect(core[0]).toBeGreaterThan(core[2])
    expect(rim[2]).toBeGreaterThan(rim[0])
  })

  it('has no jumps between its bands', () => {
    for (const edge of [0.14, 0.6]) {
      const before = discColor(edge - 1e-6)
      const after = discColor(edge + 1e-6)
      for (let k = 0; k < 3; k++) expect(before[k]).toBeCloseTo(after[k]!, 3)
    }
  })
})

describe('crowding', () => {
  it('counts stars per unit of area, whatever order they come in', () => {
    // Evenly spread over a disc of radius 1: distance = sqrt of an even spread.
    const count = 5000
    const t = Float32Array.from({ length: count }, (_, i) => Math.sqrt(starNoise(i, 21)))
    const result = crowding(t)
    const expected = count / Math.PI
    let off = 0
    for (let i = 0; i < count; i++) if (Math.abs(result[i]! / expected - 1) > 0.25) off++
    expect(off / count).toBeLessThan(0.02)
  })

  it('is higher where the stars are packed', () => {
    const t = Float32Array.from({ length: 4000 }, (_, i) => starNoise(i, 22) ** 2)
    const result = crowding(t)
    const near = [...t.keys()].filter((i) => t[i]! < 0.05)
    const far = [...t.keys()].filter((i) => t[i]! > 0.7)
    const mean = (ids: number[]) => ids.reduce((sum, i) => sum + result[i]!, 0) / ids.length
    expect(mean(near)).toBeGreaterThan(mean(far) * 10)
  })
})

describe('discGlow', () => {
  it('is strongest in the middle and never more than a pixel can show', () => {
    expect(discGlow(0)).toBeLessThanOrEqual(1)
    expect(discGlow(0)).toBeGreaterThan(discGlow(0.3))
    expect(discGlow(0.3)).toBeGreaterThan(discGlow(1))
    expect(discGlow(2)).toBeGreaterThan(0)
  })
})

describe('brightestStar', () => {
  it('holds stars back near the middle and lets them shine at the rim', () => {
    expect(brightestStar(0)).toBeLessThan(0.5)
    expect(brightestStar(0.4)).toBeGreaterThan(brightestStar(0.2))
    expect(brightestStar(0.7)).toBe(1)
    expect(brightestStar(1.5)).toBe(1)
  })
})

describe('trailingTurn', () => {
  /** Two arms in the XZ plane; seen from +Y, each falls back clockwise on its way out when `sense` is 1. */
  function spiral(sense: 1 | -1, count = 3000) {
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const distance = 8 + 60 * starNoise(i, 31)
      const scatter = (starNoise(i, 32) - 0.5) * 0.5
      const angle = -sense * 2.2 * Math.log(distance) + (i % 2) * Math.PI + scatter
      positions[i * 3] = Math.cos(angle) * distance
      positions[i * 3 + 1] = (starNoise(i, 33) - 0.5) * 2
      positions[i * 3 + 2] = -Math.sin(angle) * distance
    }
    return positions
  }

  it('turns counterclockwise when the arms fall back clockwise', () => {
    expect(trailingTurn(spiral(1), 60)).toBe(1)
  })

  it('turns the other way for the mirror image', () => {
    expect(trailingTurn(spiral(-1), 60)).toBe(-1)
  })

  it('is not fooled by a lopsided disc', () => {
    // The same arms, squashed along one axis: an oval adds a strong pattern of its own.
    const positions = spiral(-1)
    for (let i = 0; i < positions.length; i += 3) positions[i]! *= 0.8
    expect(trailingTurn(positions, 60)).toBe(-1)
  })
})

describe('buildGalaxy', () => {
  const RADIUS = 70
  const disc = tiltedDisc(6000)
  const galaxy = buildGalaxy(disc.points, null, RADIUS)
  const count = galaxy.sizes.length
  const distance = (i: number) => Math.hypot(galaxy.positions[i * 3]!, galaxy.positions[i * 3 + 2]!)

  it('lays the disc flat in the XZ plane around the origin', () => {
    let tallest = 0
    for (let i = 0; i < count; i++) tallest = Math.max(tallest, Math.abs(galaxy.positions[i * 3 + 1]!))
    // The source disc is 1.2 thick and 30 in radius; scaled to 70 that is under 2 either way.
    expect(tallest).toBeLessThan(2.5)
  })

  it('scales so that nine stars in ten lie within the radius', () => {
    let inside = 0
    for (let i = 0; i < count; i++) if (distance(i) <= RADIUS * 1.0001) inside++
    expect(inside / count).toBeCloseTo(0.9, 2)
  })

  it('keeps every star, with colours and sizes that can be drawn', () => {
    expect(galaxy.positions).toHaveLength(count * 3)
    expect(galaxy.colors).toHaveLength(count * 3)
    for (let i = 0; i < count; i++) {
      expect(galaxy.sizes[i]).toBeGreaterThan(0)
      for (let k = 0; k < 3; k++) {
        expect(galaxy.colors[i * 3 + k]).toBeGreaterThanOrEqual(0)
        expect(galaxy.colors[i * 3 + k]).toBeLessThanOrEqual(1)
      }
    }
  })

  it('makes the core warm and dim, the outskirts blue and bright', () => {
    const average = (pick: (i: number) => boolean) => {
      const sum = [0, 0, 0]
      let n = 0
      for (let i = 0; i < count; i++) {
        // Showpieces have colours of their own; leave them out.
        if (!pick(i) || galaxy.sizes[i]! > GIANT_SIZE * RADIUS) continue
        for (let k = 0; k < 3; k++) sum[k]! += galaxy.colors[i * 3 + k]!
        n++
      }
      return sum.map((value) => value / n)
    }
    const core = average((i) => distance(i) < RADIUS * 0.08)
    const rim = average((i) => distance(i) > RADIUS * 0.8)
    expect(core[0]!).toBeGreaterThan(core[2]! * 1.3)
    expect(rim[2]!).toBeGreaterThan(rim[0]! * 1.3)
    // This test disc is only mildly crowded in the middle; the real model is far more so.
    expect(Math.max(...rim)).toBeGreaterThan(Math.max(...core) * 1.2)
  })

  it('picks out a few showpieces, and none of the pink ones in the core', () => {
    let showpieces = 0
    for (let i = 0; i < count; i++) {
      if (galaxy.sizes[i]! <= GIANT_SIZE * RADIUS) continue
      showpieces++
      const pink = galaxy.colors[i * 3]! > galaxy.colors[i * 3 + 2]! * 1.2
      if (pink) expect(distance(i)).toBeGreaterThan(RADIUS * 0.15)
    }
    expect(showpieces / count).toBeGreaterThan(0.005)
    expect(showpieces / count).toBeLessThan(0.05)
  })

  it('gives the same galaxy every time', () => {
    const again = buildGalaxy(disc.points, null, RADIUS)
    expect(again.colors).toEqual(galaxy.colors)
    expect(again.sizes).toEqual(galaxy.sizes)
  })

  it('lets the model\'s own colours tint ordinary stars', () => {
    const tints = new Float32Array(count * 3).fill(1)
    for (let i = 0; i < count; i++) tints[i * 3] = 0.5 // every star short of red
    const tinted = buildGalaxy(disc.points, tints, RADIUS)
    let redder = 0
    for (let i = 0; i < count; i++) if (tinted.colors[i * 3]! > galaxy.colors[i * 3]! + 1e-6) redder++
    expect(redder).toBe(0)
    expect(tinted.colors).not.toEqual(galaxy.colors)
  })
})
