import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import { BoxGeometry, MathUtils, type Mesh } from 'three'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'
import { useModel } from '@/scenes/shared/useModel'
import { around, lathe, spread } from './shapes'
import { MUSEUM, MUSEUM_DOME_URL } from './world-data'

// The satellite museum, built in code: a low white drum banded in the violet of the 2022 building,
// a ring of tall lit windows, a porch on two columns and a glass dome on the roof. It stands on
// its origin (the floor of its block) with the door facing +z.

const RADIUS = 27
const PLINTH = 1.2
const WALL_HEIGHT = 16
/** Height of the roof. */
const ROOF = PLINTH + WALL_HEIGHT

/** The dome model is 8.3 across and stands on short legs; its rim is this far above its origin. */
const DOME_SCALE = 4.6
const DOME_RIM = 0.59
/** A low ring on the roof that the dome sits on, hiding its legs. */
const COLLAR = { radius: 20.2, height: 1 } as const

const STONE = '#9aa0b3'
const WALL = '#eef0f6'
const VIOLET = '#4a2fb5'
const GLASS = '#c3d3ff'
const ROOFING = '#4b5063'

/** How far each side of the door the wall is left free of windows, in radians. */
const DOOR_GAP = 0.4
const WINDOWS = spread(22, DOOR_GAP)
const WINDOW_Y = PLINTH + 8.2

const PLINTH_GEOMETRY = lathe([
  [0, 0],
  [RADIUS + 1.8, 0],
  [RADIUS + 1.8, PLINTH * 0.6],
  [RADIUS + 1.2, PLINTH],
  [0, PLINTH],
])
/** A violet band round the foot of the wall and a cornice round its top. */
const BAND_GEOMETRY = lathe([
  [RADIUS, PLINTH],
  [RADIUS + 0.3, PLINTH],
  [RADIUS + 0.3, PLINTH + 2.4],
  [RADIUS, PLINTH + 2.4],
])
const CORNICE_GEOMETRY = lathe([
  [RADIUS, ROOF - 2.4],
  [RADIUS + 1.1, ROOF - 1.8],
  [RADIUS + 1.1, ROOF],
  [0, ROOF],
])
const FRAME_GEOMETRY = around(new BoxGeometry(4.2, 9, 0.4).translate(0, WINDOW_Y, 0), RADIUS, WINDOWS)
const PANE_GEOMETRY = around(new BoxGeometry(3.4, 8.2, 0.6).translate(0, WINDOW_Y, 0), RADIUS, WINDOWS)

/** The porch: how far its floor and its roof reach out from the wall, and how wide they are. */
const PORCH = { width: 17, reach: 8, height: 11.4 } as const
const PORCH_Z = RADIUS - 1 + (PORCH.reach + 1) / 2

const SIGN: LabelOptions = {
  width: 1024,
  height: 160,
  lines: [{ text: '인공위성 박물관', size: 104, weight: 800, color: '#fde68a' }],
}

/** The museum of satellites and nebulae. Solid: the drum and its porch cannot be walked through. */
export function Museum() {
  const { scene } = useModel(MUSEUM_DOME_URL)
  const dome = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((child) => {
      if ((child as Mesh).isMesh) child.castShadow = true
    })
    return copy
  }, [scene])

  return (
    <RigidBody type="fixed" colliders={false} position={MUSEUM.position} rotation={[0, MathUtils.degToRad(MUSEUM.facingDeg), 0]}>
      <CylinderCollider args={[(ROOF + 2) / 2, RADIUS + 1.2]} position={[0, (ROOF + 2) / 2, 0]} />
      {/* the porch floor, the doorway and the two columns */}
      <CuboidCollider args={[PORCH.width / 2, PLINTH / 2, (PORCH.reach + 1) / 2]} position={[0, PLINTH / 2, PORCH_Z]} />
      <CuboidCollider args={[6.5, 6, 2]} position={[0, PLINTH + 6, RADIUS + 1]} />
      <CylinderCollider args={[PORCH.height / 2, 0.9]} position={[-7, PLINTH + PORCH.height / 2, RADIUS + PORCH.reach - 1.4]} />
      <CylinderCollider args={[PORCH.height / 2, 0.9]} position={[7, PLINTH + PORCH.height / 2, RADIUS + PORCH.reach - 1.4]} />

      <mesh geometry={PLINTH_GEOMETRY} castShadow receiveShadow>
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh position={[0, PLINTH + WALL_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[RADIUS, RADIUS, WALL_HEIGHT, 64, 1, true]} />
        <meshStandardMaterial color={WALL} roughness={0.85} />
      </mesh>
      <mesh geometry={BAND_GEOMETRY}>
        <meshStandardMaterial color={VIOLET} roughness={0.6} />
      </mesh>
      <mesh geometry={CORNICE_GEOMETRY} castShadow>
        <meshStandardMaterial color={VIOLET} roughness={0.6} />
      </mesh>
      <mesh geometry={FRAME_GEOMETRY}>
        <meshStandardMaterial color={VIOLET} roughness={0.6} />
      </mesh>
      <mesh geometry={PANE_GEOMETRY}>
        <meshStandardMaterial color={GLASS} emissive={GLASS} emissiveIntensity={0.45} roughness={0.25} />
      </mesh>

      {/* the roof, and the dome on its collar */}
      <mesh position={[0, ROOF + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[RADIUS + 1.1, 64]} />
        <meshStandardMaterial color={ROOFING} roughness={0.9} />
      </mesh>
      <mesh position={[0, ROOF + COLLAR.height / 2, 0]} castShadow>
        <cylinderGeometry args={[COLLAR.radius, COLLAR.radius + 0.6, COLLAR.height, 48]} />
        <meshStandardMaterial color={WALL} roughness={0.85} />
      </mesh>
      <primitive object={dome} position={[0, ROOF + COLLAR.height - DOME_RIM * DOME_SCALE, 0]} scale={DOME_SCALE} />

      {/* the porch: a floor, a doorway standing out of the wall, a roof on two columns */}
      <mesh position={[0, PLINTH / 2, PORCH_Z]} castShadow receiveShadow>
        <boxGeometry args={[PORCH.width, PLINTH, PORCH.reach + 1]} />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh position={[0, PLINTH / 4, PORCH_Z + 1.2]} receiveShadow>
        <boxGeometry args={[PORCH.width + 2.4, PLINTH / 2, PORCH.reach + 3.4]} />
        <meshStandardMaterial color="#8a90a4" roughness={0.9} />
      </mesh>
      <mesh position={[0, PLINTH + 5.4, RADIUS + 1]} castShadow>
        <boxGeometry args={[13, 10.8, 4]} />
        <meshStandardMaterial color={WALL} roughness={0.85} />
      </mesh>
      <mesh position={[0, PLINTH + 4.3, RADIUS + 3.02]}>
        <boxGeometry args={[8.6, 8.6, 0.2]} />
        <meshStandardMaterial color={VIOLET} roughness={0.6} />
      </mesh>
      <mesh position={[0, PLINTH + 3.9, RADIUS + 3.1]}>
        <boxGeometry args={[7.4, 7.8, 0.2]} />
        <meshStandardMaterial color={GLASS} emissive={GLASS} emissiveIntensity={0.6} roughness={0.25} />
      </mesh>
      {/* the two leaves of the door */}
      <mesh position={[0, PLINTH + 3.9, RADIUS + 3.2]}>
        <boxGeometry args={[0.24, 7.8, 0.1]} />
        <meshStandardMaterial color={VIOLET} roughness={0.6} />
      </mesh>
      <mesh position={[0, PLINTH + PORCH.height + 0.45, RADIUS + PORCH.reach / 2 - 0.5]} castShadow>
        <boxGeometry args={[PORCH.width, 0.9, PORCH.reach + 1]} />
        <meshStandardMaterial color={VIOLET} roughness={0.6} />
      </mesh>
      {[-7, 7].map((x) => (
        <mesh key={x} position={[x, PLINTH + PORCH.height / 2, RADIUS + PORCH.reach - 1.4]} castShadow>
          <cylinderGeometry args={[0.75, 0.85, PORCH.height, 20]} />
          <meshStandardMaterial color={WALL} roughness={0.7} />
        </mesh>
      ))}

      {/* its name on a board standing along the front of the porch roof */}
      <mesh position={[0, PLINTH + PORCH.height + 2.15, RADIUS + PORCH.reach - 1.2]} castShadow>
        <boxGeometry args={[15, 2.5, 0.5]} />
        <meshStandardMaterial color="#1b1f3b" roughness={0.7} />
      </mesh>
      <Label position={[0, PLINTH + PORCH.height + 2.15, RADIUS + PORCH.reach - 0.93]} size={[13.4, 2.1]} label={SIGN} transparent />
    </RigidBody>
  )
}
