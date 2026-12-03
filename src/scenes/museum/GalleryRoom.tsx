import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo } from 'react'
import { BoxGeometry, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  BEAMS,
  FRAMES,
  HALF_LENGTH,
  HALF_WIDTH,
  PANEL_FEET,
  PANELS,
  SHELL,
  SKIRTING,
  SOLIDS,
  SUN_PATCHES,
  type Box,
  type SunPatch,
} from './gallery-room'

/** Side of one floor tile. */
const TILE = 3.5

/** Many boxes as one mesh, so the whole hall is a handful of draw calls. */
function boxes(list: readonly Box[]): BufferGeometry {
  const parts = list.map(({ size, position }) => new BoxGeometry(...size).translate(...position))
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  if (!geometry) throw new Error('no boxes to merge')
  return geometry
}

/** The sunlit patches as flat quads lying just above the floor. */
function patches(list: readonly SunPatch[]): BufferGeometry {
  const positions: number[] = []
  const indices: number[] = []
  list.forEach((corners, index) => {
    for (const [x, z] of corners) positions.push(x, 0.02, z)
    const first = index * 4
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  return geometry
}

const SHELL_GEOMETRY = boxes(SHELL)
const BEAM_GEOMETRY = boxes(BEAMS)
/** Window frames and skirting share a colour, so they are one mesh. */
const FRAME_GEOMETRY = boxes([...FRAMES, ...SKIRTING])
const PANEL_GEOMETRY = boxes(PANELS)
const FOOT_GEOMETRY = boxes(PANEL_FEET)
const SUN_GEOMETRY = patches(SUN_PATCHES)

/** One pale stone tile with a thin joint round it, repeated across the floor. */
function tiles(): CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = '#a4abb9'
    context.fillRect(0, 0, size, size)
    context.fillStyle = '#c2c8d3'
    context.fillRect(2, 2, size - 4, size - 4)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set((2 * HALF_WIDTH) / TILE, (2 * HALF_LENGTH) / TILE)
  texture.anisotropy = 8
  return texture
}

/** The hall of the second floor: floor, walls with their windows, ceiling beams and picture panels. */
export function GalleryRoom() {
  const floor = useMemo(() => tiles(), [])
  useEffect(() => () => floor.dispose(), [floor])

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {SOLIDS.map(({ size, position }) => (
          <CuboidCollider key={position.join()} args={[size[0] / 2, size[1] / 2, size[2] / 2]} position={position} />
        ))}
      </RigidBody>

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2 * HALF_WIDTH, 2 * HALF_LENGTH]} />
        <meshStandardMaterial map={floor} roughness={0.55} />
      </mesh>
      {/* sunlight through the windows of one side */}
      <mesh geometry={SUN_GEOMETRY}>
        <meshBasicMaterial color="#fff4d9" transparent opacity={0.75} depthWrite={false} side={DoubleSide} toneMapped={false} />
      </mesh>

      <mesh geometry={SHELL_GEOMETRY}>
        <meshStandardMaterial color="#e9ecf2" roughness={0.9} />
      </mesh>
      <mesh geometry={BEAM_GEOMETRY}>
        <meshStandardMaterial color="#b98f66" roughness={0.7} />
      </mesh>
      <mesh geometry={FRAME_GEOMETRY}>
        <meshStandardMaterial color="#3b4252" roughness={0.6} />
      </mesh>
      <mesh geometry={PANEL_GEOMETRY}>
        <meshStandardMaterial color="#f5f2ea" roughness={0.9} />
      </mesh>
      <mesh geometry={FOOT_GEOMETRY}>
        <meshStandardMaterial color="#3b4252" roughness={0.6} />
      </mesh>
    </>
  )
}
