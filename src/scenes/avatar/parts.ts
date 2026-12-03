import {
  BackSide,
  Box3,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The mascot is drawn the way the logo draws it: flat colour, one band of shadow at the lower
// right, and a dark line around every part. None of it reacts to the lights of the scene, so the
// character looks the same in the town, in the museum and on the moon.

/** Colours taken from the logo. */
export const INK = '#1b1f33'
export const BODY = '#fbfaf5'
export const BODY_SHADE = '#3bb273'
export const GOLD = '#ffd84a'
export const GOLD_SHADE = '#f0981c'

/** Line width around the large parts, in the avatar's own units (it stands about 5 tall). */
export const LINE = 0.07

/** A part and the slightly larger copy that shows around it as its outline. */
export interface Outlined {
  fill: BufferGeometry
  hull: BufferGeometry
}

/**
 * The same shape grown outward by `thickness` along its surface. Drawn in ink with only its inner
 * faces showing, it appears as a line around the original. For rounded shapes.
 */
export function grown(geometry: BufferGeometry, thickness: number): BufferGeometry {
  const bare = geometry.clone()
  bare.deleteAttribute('normal')
  bare.deleteAttribute('uv')
  // Corners that touch become one vertex, so each gets a single direction to move in and the
  // grown shape has no cracks along seams and hard edges.
  const hull = mergeVertices(bare, 1e-4)
  bare.dispose()
  hull.computeVertexNormals()
  const position = hull.getAttribute('position')
  const normal = hull.getAttribute('normal')
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(
      i,
      position.getX(i) + normal.getX(i) * thickness,
      position.getY(i) + normal.getY(i) * thickness,
      position.getZ(i) + normal.getZ(i) * thickness,
    )
  }
  hull.deleteAttribute('normal')
  return hull
}

/**
 * The same shape stretched about its middle until every side has moved out by `thickness`. For
 * flat and angular shapes, where growing along the surface would leave thin sides without a line.
 */
export function stretched(geometry: BufferGeometry, thickness: number): BufferGeometry {
  const hull = geometry.clone()
  hull.deleteAttribute('normal')
  hull.deleteAttribute('uv')
  const box = new Box3().setFromBufferAttribute(hull.getAttribute('position') as Float32BufferAttribute)
  const center = box.getCenter(new Vector3())
  const size = box.getSize(new Vector3())
  const grow = (length: number) => (length > 0 ? (length + thickness * 2) / length : 1)
  hull.translate(-center.x, -center.y, -center.z)
  hull.scale(grow(size.x), grow(size.y), grow(size.z))
  hull.translate(center.x, center.y, center.z)
  return hull
}

/** A rounded part with its outline. */
export function rounded(geometry: BufferGeometry, line = LINE): Outlined {
  return { fill: geometry, hull: grown(geometry, line) }
}

/** A flat or angular part with its outline. */
export function angular(geometry: BufferGeometry, line = LINE): Outlined {
  return { fill: geometry, hull: stretched(geometry, line) }
}

/** An egg: an ellipsoid whose upper and lower halves have different heights. Centre at the join. */
export function egg(rx: number, top: number, bottom: number, rz: number): BufferGeometry {
  const geometry = new SphereGeometry(1, 32, 24)
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const ry = y >= 0 ? top : bottom
    position.setXYZ(i, x * rx, y * ry, z * rz)
    const length = Math.hypot(x / rx, y / ry, z / rz) || 1
    normal.setXYZ(i, x / rx / length, y / ry / length, z / rz / length)
  }
  return geometry
}

/** A stubby limb hanging from its joint: the origin is just inside its upper end. */
export function limb(radius: number, length: number, depth = 1): BufferGeometry {
  const geometry = new CapsuleGeometry(radius, length, 6, 14)
  geometry.translate(0, -(length / 2 + radius * 0.6), 0)
  geometry.scale(1, 1, depth)
  return geometry
}

const RIBBON_DEPTH = 0.14

/** A strip of scarf hanging from the origin, optionally ending in a swallow tail. */
function strip(width: number, length: number, notch: number, depth: number): BufferGeometry {
  const half = width / 2
  const outline = new Shape()
  outline.moveTo(-half, 0)
  outline.lineTo(half, 0)
  outline.lineTo(half, -length)
  if (notch > 0) outline.lineTo(0, -length + notch)
  outline.lineTo(-half, -length)
  outline.closePath()
  const geometry = new ExtrudeGeometry(outline, { depth, bevelEnabled: false })
  geometry.translate(0, 0, -depth / 2)
  return geometry
}

function ribbon(width: number, length: number, notch = 0, line = 0.05): Outlined {
  const hull = strip(width + line * 2, length + line * 2, notch, RIBBON_DEPTH + line * 2)
  hull.translate(0, line, 0)
  hull.deleteAttribute('normal')
  hull.deleteAttribute('uv')
  return { fill: strip(width, length, notch, RIBBON_DEPTH), hull }
}

/** A crown: a band whose upper edge rises to `points` tips. Stands on the origin. */
function crown(radius: number, height: number, points: number): BufferGeometry {
  const corners = points * 2
  const vertices: number[] = []
  const at = (i: number, top: boolean): [number, number, number] => {
    const angle = (i / corners) * Math.PI * 2
    // The band flares a little, and every other corner of the upper edge is a tip.
    const r = top ? radius * 1.16 : radius
    const y = top ? (i % 2 === 0 ? height : height * 0.52) : 0
    return [Math.cos(angle) * r, y, Math.sin(angle) * r]
  }
  for (let i = 0; i < corners; i++) {
    const next = (i + 1) % corners
    const [a, b, c, d] = [at(i, false), at(next, false), at(next, true), at(i, true)]
    // wall, floor, and a lid that dips to the middle
    vertices.push(...a, ...c, ...b, ...a, ...d, ...c)
    vertices.push(0, 0, 0, ...a, ...b)
    vertices.push(0, height * 0.4, 0, ...c, ...d)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return geometry
}

/** A pointed hat with a brim, turned on a lathe. Stands on the origin. */
function pointedHat(brim: number, radius: number, height: number): BufferGeometry {
  const profile = [
    new Vector2(0, 0),
    new Vector2(brim, 0),
    new Vector2(brim, 0.09),
    new Vector2(radius, 0.16),
    new Vector2(radius * 0.62, height * 0.42),
    new Vector2(radius * 0.26, height * 0.78),
    new Vector2(0, height),
  ]
  return new LatheGeometry(profile, 28)
}

/** A five-pointed star standing upright, its middle on the origin. */
export function star(radius: number, depth: number): BufferGeometry {
  const outline = new Shape()
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i / 10) * Math.PI * 2
    const r = i % 2 === 0 ? radius : radius * 0.48
    if (i === 0) outline.moveTo(Math.cos(angle) * r, Math.sin(angle) * r)
    else outline.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
  }
  outline.closePath()
  const geometry = new ExtrudeGeometry(outline, { depth, bevelEnabled: false })
  geometry.translate(0, 0, -depth / 2)
  return geometry
}

function scarfRing(): BufferGeometry {
  const geometry = new TorusGeometry(0.72, 0.27, 12, 36)
  geometry.rotateX(Math.PI / 2)
  geometry.scale(1, 0.85, 0.95)
  return geometry
}

export function ellipsoid(rx: number, ry: number, rz: number, detail = 16): BufferGeometry {
  const geometry = new SphereGeometry(1, detail, Math.max(8, Math.round(detail * 0.75)))
  geometry.scale(rx, ry, rz)
  return geometry
}

/** Lengths of the three strips of the scarf's tail, from the knot outward. */
export const TAIL_LENGTHS = [0.7, 0.66, 0.82] as const

// Every avatar shares these: the parts are identical, only where they are placed differs.
export const SHAPES = {
  head: rounded(egg(1.22, 1.2, 0.9, 1.12)),
  torso: rounded(egg(0.92, 1.15, 0.85, 0.8)),
  arm: rounded(limb(0.2, 0.5), 0.06),
  leg: rounded(limb(0.3, 0.3, 1.15), 0.06),
  scarf: rounded(scarfRing(), 0.06),
  knot: rounded(ellipsoid(0.3, 0.25, 0.22), 0.05),
  tail: [ribbon(0.44, TAIL_LENGTHS[0]), ribbon(0.46, TAIL_LENGTHS[1]), ribbon(0.5, TAIL_LENGTHS[2], 0.3)],
  eye: ellipsoid(0.105, 0.185, 0.06),
  crown: angular(crown(0.36, 0.5, 5), 0.055),
  witchHat: rounded(pointedHat(1.2, 0.72, 1.75), 0.06),
  hatBand: rounded(new TorusGeometry(0.71, 0.085, 8, 28).rotateX(Math.PI / 2), 0.03),
  ear: rounded(ellipsoid(0.27, 0.95, 0.17, 20), 0.06),
  earInside: ellipsoid(0.13, 0.66, 0.05),
  stalk: rounded(new CapsuleGeometry(0.055, 0.5, 4, 8), 0.04),
  star: angular(star(0.42, 0.16), 0.055),
} as const

/** Ink, seen from inside a grown shape: the outlines. */
export const LINE_MATERIAL = new MeshBasicMaterial({ color: INK, side: BackSide, toneMapped: false })
/** Ink as a surface: the eyes. */
export const INK_MATERIAL = new MeshBasicMaterial({ color: INK, toneMapped: false })
export const BLUSH_MATERIAL = new MeshBasicMaterial({ color: '#ff9db0', toneMapped: false })

/** A darker tone of the same colour, for the band of shadow. */
export function shadeOf(color: string): string {
  return `#${new Color(color).multiplyScalar(0.58).getHexString()}`
}

const materials = new Map<string, MeshMatcapMaterial>()

/**
 * Flat colour with a crescent of shadow at the lower right, wherever the part is facing: the
 * shading is looked up by which way the surface faces the viewer, not by the scene's lights.
 */
export function toonMaterial(base: string, shade: string = shadeOf(base)): MeshMatcapMaterial {
  const key = `${base}/${shade}`
  const known = materials.get(key)
  if (known) return known

  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = shade
    context.fillRect(0, 0, size, size)
    context.fillStyle = base
    context.beginPath()
    context.arc(size * 0.4, size * 0.4, size * 0.56, 0, Math.PI * 2)
    context.fill()
  }
  const matcap = new CanvasTexture(canvas)
  matcap.colorSpace = SRGBColorSpace
  const material = new MeshMatcapMaterial({ matcap, toneMapped: false })
  materials.set(key, material)
  return material
}
