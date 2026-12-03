import { ConvexHullCollider, CuboidCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo } from 'react'
import {
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  CylinderGeometry,
  MathUtils,
  Path,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LAMP_REACH, LAMPS } from './town-decor'
import {
  ASPHALT,
  LOT_Y,
  LOTS,
  MARKINGS,
  OUTSIDE_Y,
  ROAD_Y,
  TOWN,
  WALK_CORNERS,
  WALK_STRIPS,
  WALK_WIDTH,
  WALK_Y,
  type Rect,
  type WalkCorner,
} from './town-plan'

// The ground of the town, built from the plan in `town-plan.ts`: asphalt with its paint, raised
// walks with rounded corners, the paved courts the buildings stand in, and dark open land beyond.
// Nothing is loaded for it. The lamps do not light the scene; their light on the ground is painted
// into one small texture that every piece of ground shares.

/** How far down the sides of the walks reach: below the courts, so no gap shows. */
const BASE_Y = LOT_Y - 0.5
const WALK_HEIGHT = WALK_Y - BASE_Y
const WALK_MIDDLE = BASE_Y + WALK_HEIGHT / 2
const TOWN_WIDTH = TOWN.x1 - TOWN.x0
const TOWN_LENGTH = TOWN.z1 - TOWN.z0
/** The paint lies this far above the asphalt. */
const PAINT_LIFT = 0.04

/** Sizes of one tile of each texture, in scene units. */
const TILE = { asphalt: 9, walk: 5, lot: 12, outside: 60 } as const

function merged(parts: BufferGeometry[]): BufferGeometry {
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  if (!geometry) throw new Error('nothing to merge')
  return geometry
}

/**
 * Gives a piece of ground its texture coordinates from where it lies: `uv` counts tiles, and `uv1`
 * runs once across the whole town, for the lamplight.
 */
function mapped(geometry: BufferGeometry, tile: number): BufferGeometry {
  const position = geometry.getAttribute('position')
  const uv = new Float32Array(position.count * 2)
  const uv1 = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    uv[i * 2] = x / tile
    uv[i * 2 + 1] = z / tile
    uv1[i * 2] = (x - TOWN.x0) / TOWN_WIDTH
    uv1[i * 2 + 1] = (z - TOWN.z0) / TOWN_LENGTH
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setAttribute('uv1', new BufferAttribute(uv1, 2))
  return geometry
}

const centre = (rect: Rect) => [(rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2] as const
const flat = (rect: Rect, y: number) =>
  new PlaneGeometry(rect.x1 - rect.x0, rect.z1 - rect.z0).rotateX(-Math.PI / 2).translate(centre(rect)[0], y, centre(rect)[1])
const strip = (rect: Rect) => new BoxGeometry(rect.x1 - rect.x0, WALK_HEIGHT, rect.z1 - rect.z0).translate(centre(rect)[0], WALK_MIDDLE, centre(rect)[1])
const wedge = (corner: WalkCorner) =>
  new CylinderGeometry(WALK_WIDTH, WALK_WIDTH, WALK_HEIGHT, 14, 1, false, MathUtils.degToRad(corner.startDeg), Math.PI / 2).translate(
    corner.x,
    WALK_MIDDLE,
    corner.z,
  )

const ASPHALT_GEOMETRY = mapped(merged(ASPHALT.map((rect) => flat(rect, ROAD_Y))), TILE.asphalt)
const LOT_GEOMETRY = mapped(merged(LOTS.map((rect) => flat(rect, LOT_Y))), TILE.lot)
const WALK_GEOMETRY = mapped(merged([...WALK_STRIPS.map(strip), ...WALK_CORNERS.map(wedge)]), TILE.walk)
const WHITE_GEOMETRY = mapped(merged(MARKINGS.white.map((rect) => flat(rect, ROAD_Y + PAINT_LIFT))), TILE.asphalt)
const YELLOW_GEOMETRY = mapped(merged(MARKINGS.yellow.map((rect) => flat(rect, ROAD_Y + PAINT_LIFT))), TILE.asphalt)
/** The corners of the walks as points, for colliders of exactly their shape. */
const CORNER_HULLS = WALK_CORNERS.map((corner) => {
  const geometry = wedge(corner)
  const points = new Float32Array(geometry.getAttribute('position').array)
  geometry.dispose()
  return points
})

/** How far the open land reaches from the middle of the town. */
const OUTSIDE_RADIUS = 2600
const TOWN_MIDDLE = [(TOWN.x0 + TOWN.x1) / 2, (TOWN.z0 + TOWN.z1) / 2] as const

/** The land round the town: a wide disc with the town cut out of it. */
const OUTSIDE_GEOMETRY = (() => {
  // Drawn in a plane that is then laid down, so `y` here is -z in the scene.
  const land = new Shape().absarc(TOWN_MIDDLE[0], -TOWN_MIDDLE[1], OUTSIDE_RADIUS, 0, Math.PI * 2, false)
  const town = new Path()
  town.moveTo(TOWN.x0, -TOWN.z0)
  town.lineTo(TOWN.x1, -TOWN.z0)
  town.lineTo(TOWN.x1, -TOWN.z1)
  town.lineTo(TOWN.x0, -TOWN.z1)
  town.closePath()
  land.holes.push(town)
  return mapped(new ShapeGeometry(land, 48).rotateX(-Math.PI / 2).translate(0, OUTSIDE_Y, 0), TILE.outside)
})()

/** A number between 0 and 1 that depends only on `seed`, so the textures come out the same every time. */
function noise(seed: number): number {
  const value = Math.sin(seed * 127.1) * 43758.5453
  return value - Math.floor(value)
}

function tiling(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

/** A flat colour with small specks of other shades scattered over it: asphalt, or bare earth. */
function speckled(base: string, specks: readonly string[], count: number): CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = base
    context.fillRect(0, 0, size, size)
    for (let i = 0; i < count; i++) {
      context.fillStyle = specks[i % specks.length]!
      const dot = 1 + Math.floor(noise(i + 0.5) * 2)
      context.fillRect(Math.floor(noise(i) * size), Math.floor(noise(i + 0.25) * size), dot, dot)
    }
  }
  return tiling(canvas)
}

/** Square paving stones, `across` to a side, each a slightly different shade, with a thin joint between them. */
function paved(shades: readonly string[], joint: string, across: number): CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = joint
    context.fillRect(0, 0, size, size)
    const stone = size / across
    for (let i = 0; i < across; i++) {
      for (let j = 0; j < across; j++) {
        context.fillStyle = shades[Math.floor(noise(i * 7 + j * 13 + 1) * shades.length)]!
        context.fillRect(i * stone + 1, j * stone + 1, stone - 2, stone - 2)
      }
    }
  }
  return tiling(canvas)
}

/** Canvas pixels per scene unit in the lamplight texture. */
const LIGHT_SCALE = 2
/** How far the light of one lamp reaches on the ground. */
const LIGHT_RADIUS = 24

/** The pools of light under the street lamps, painted over the whole town at once. */
function lamplight(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = TOWN_WIDTH * LIGHT_SCALE
  canvas.height = TOWN_LENGTH * LIGHT_SCALE
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = '#000'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.globalCompositeOperation = 'lighter'
    for (const lamp of LAMPS) {
      const facing = MathUtils.degToRad(lamp.facingDeg)
      const x = (lamp.x + Math.sin(facing) * LAMP_REACH - TOWN.x0) * LIGHT_SCALE
      const y = (lamp.z + Math.cos(facing) * LAMP_REACH - TOWN.z0) * LIGHT_SCALE
      const glow = context.createRadialGradient(x, y, 0, x, y, LIGHT_RADIUS * LIGHT_SCALE)
      glow.addColorStop(0, 'rgba(255, 206, 140, 0.95)')
      glow.addColorStop(0.3, 'rgba(255, 196, 128, 0.45)')
      glow.addColorStop(0.65, 'rgba(255, 188, 120, 0.12)')
      glow.addColorStop(1, 'rgba(255, 180, 110, 0)')
      context.fillStyle = glow
      context.fillRect(x - LIGHT_RADIUS * LIGHT_SCALE, y - LIGHT_RADIUS * LIGHT_SCALE, LIGHT_RADIUS * LIGHT_SCALE * 2, LIGHT_RADIUS * LIGHT_SCALE * 2)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  // It is laid over the town with the second set of texture coordinates (`uv1`); row 0 of the
  // canvas is the north edge of the town, where that is 0.
  texture.channel = 1
  texture.flipY = false
  return texture
}

/**
 * How strongly the lamplight shows on the ground. The pale paving throws back far more of it than
 * the asphalt does, and would turn white under a lamp at the same strength.
 */
const LAMPLIGHT = { asphalt: 30, paving: 11 } as const

/** The town's ground. Solid: asphalt, walks and courts are colliders of their own shapes. */
export function TownGround() {
  const textures = useMemo(
    () => ({
      asphalt: speckled('#3b3e47', ['#474a54', '#31333b', '#52555f'], 2600),
      walk: paved(['#8d919d', '#868a96', '#9498a4'], '#6c707b', 2),
      lot: paved(['#b4b0a4', '#aca89c', '#bab6ab'], '#98958a', 4),
      outside: speckled('#22242b', ['#2a2c34', '#1c1e24', '#30323a'], 1800),
      light: lamplight(),
    }),
    [],
  )
  useEffect(
    () => () => {
      for (const texture of Object.values(textures)) texture.dispose()
    },
    [textures],
  )

  return (
    <RigidBody type="fixed" colliders={false}>
      {ASPHALT.map((rect) => (
        <CuboidCollider
          key={`road ${rect.x0} ${rect.z0}`}
          args={[(rect.x1 - rect.x0) / 2, 2, (rect.z1 - rect.z0) / 2]}
          position={[centre(rect)[0], ROAD_Y - 2, centre(rect)[1]]}
        />
      ))}
      {LOTS.map((rect) => (
        <CuboidCollider
          key={`lot ${rect.x0} ${rect.z0}`}
          args={[(rect.x1 - rect.x0) / 2, 2, (rect.z1 - rect.z0) / 2]}
          position={[centre(rect)[0], LOT_Y - 2, centre(rect)[1]]}
        />
      ))}
      {WALK_STRIPS.map((rect) => (
        <CuboidCollider
          key={`walk ${rect.x0} ${rect.z0}`}
          args={[(rect.x1 - rect.x0) / 2, WALK_HEIGHT / 2, (rect.z1 - rect.z0) / 2]}
          position={[centre(rect)[0], WALK_MIDDLE, centre(rect)[1]]}
        />
      ))}
      {CORNER_HULLS.map((points, index) => (
        <ConvexHullCollider key={index} args={[points]} />
      ))}
      {/* the open land: anyone who walks out of the town can walk back in */}
      <CuboidCollider args={[900, 2, 900]} position={[TOWN_MIDDLE[0], OUTSIDE_Y - 2, TOWN_MIDDLE[1]]} />

      <mesh geometry={ASPHALT_GEOMETRY} receiveShadow>
        <meshStandardMaterial map={textures.asphalt} lightMap={textures.light} lightMapIntensity={LAMPLIGHT.asphalt} roughness={0.95} />
      </mesh>
      <mesh geometry={WHITE_GEOMETRY} receiveShadow>
        <meshStandardMaterial color="#d9dce2" lightMap={textures.light} lightMapIntensity={LAMPLIGHT.paving} roughness={0.8} />
      </mesh>
      <mesh geometry={YELLOW_GEOMETRY} receiveShadow>
        <meshStandardMaterial color="#e2ac3f" lightMap={textures.light} lightMapIntensity={LAMPLIGHT.paving} roughness={0.8} />
      </mesh>
      <mesh geometry={WALK_GEOMETRY} castShadow receiveShadow>
        <meshStandardMaterial map={textures.walk} lightMap={textures.light} lightMapIntensity={LAMPLIGHT.paving} roughness={0.9} />
      </mesh>
      <mesh geometry={LOT_GEOMETRY} receiveShadow>
        <meshStandardMaterial map={textures.lot} lightMap={textures.light} lightMapIntensity={LAMPLIGHT.paving} roughness={0.9} />
      </mesh>
      <mesh geometry={OUTSIDE_GEOMETRY} receiveShadow>
        <meshStandardMaterial map={textures.outside} roughness={1} />
      </mesh>
    </RigidBody>
  )
}
