// Pieces the code-built houses of the town are put together from.

import { CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** A shape turned on a lathe: `profile` is its outline from the axis outward and upward, as [radius, height] pairs. */
export const lathe = (profile: readonly (readonly [radius: number, y: number])[], segments = 40) =>
  new LatheGeometry(
    profile.map(([radius, y]) => new Vector2(radius, y)),
    segments,
  )

/** Half a disc lying flat, its straight edge on the x axis and its round side toward +z: a doorstep. */
export const step = (radius: number, height: number) =>
  new CylinderGeometry(radius, radius, height, 28, 1, false, -Math.PI / 2, Math.PI).translate(0, height / 2, 0)

/** A door with a round top, standing on the origin and facing +z. */
export function arched(width: number, straight: number, depth: number): ExtrudeGeometry {
  const outline = new Shape()
  outline.moveTo(-width / 2, 0)
  outline.lineTo(width / 2, 0)
  outline.lineTo(width / 2, straight)
  outline.absarc(0, straight, width / 2, 0, Math.PI, false)
  outline.lineTo(-width / 2, 0)
  return new ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 16 })
}

/**
 * One piece set against a round wall again and again, as a single geometry. The piece is modelled
 * at the origin facing +z; `turns` say how far round the wall each copy goes, in radians from +z
 * toward +x.
 */
export function around(piece: BufferGeometry, radius: number, turns: readonly number[]): BufferGeometry {
  const copies = turns.map((turn) => piece.clone().translate(0, 0, radius).rotateY(turn))
  const geometry = mergeGeometries(copies)
  for (const copy of copies) copy.dispose()
  piece.dispose()
  if (!geometry) throw new Error('nothing to set around the wall')
  return geometry
}

/** `count` angles spread evenly round a wall, leaving out those within `gap` radians of the front (+z). */
export function spread(count: number, gap = 0): number[] {
  return Array.from({ length: count }, (_, index) => (index / count) * Math.PI * 2)
    .map((turn) => (turn > Math.PI ? turn - Math.PI * 2 : turn))
    .filter((turn) => Math.abs(turn) > gap)
}
