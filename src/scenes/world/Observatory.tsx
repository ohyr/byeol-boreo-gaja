import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { BackSide, MathUtils } from 'three'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'
import { arched, around, lathe, spread, step } from './shapes'
import { OBSERVATORY } from './world-data'

// The observatory, built in code: a round tower with lit windows under a dome whose shutter stands
// open, a telescope looking out of it. It stands on its origin (the floor of its block) with the
// door, and the open side of the dome, facing +z.

const RADIUS = 21
const PLINTH = 1.2
const WALL_HEIGHT = 30
/** Where the wall ends and the ring the dome turns on begins. */
const EAVES = PLINTH + WALL_HEIGHT
/** Height of the dome's rim. */
const RIM = EAVES + 1.2
const DOME_RADIUS = 21.5

/** The wall leans in a little: its radius at a height above the plinth. */
const wallRadius = (height: number) => RADIUS - 0.03 * height

const STONE = '#9aa0b3'
const WALL = '#ebe7de'
const TRIM = '#8f95a3'
const DARK = '#3b4252'
const DOME = '#dfe4ec'
const GLOW = '#ffd98a'
const WOOD = '#7b4a2a'

const PLINTH_GEOMETRY = lathe([
  [0, 0],
  [RADIUS + 2, 0],
  [RADIUS + 2, PLINTH * 0.6],
  [RADIUS + 1.4, PLINTH],
  [0, PLINTH],
])
const WALL_GEOMETRY = lathe(
  [
    [wallRadius(0), 0],
    [wallRadius(WALL_HEIGHT), WALL_HEIGHT],
  ],
  64,
)
/** Two string courses round the wall, and the ring under the dome. */
const course = (height: number) =>
  lathe(
    [
      [wallRadius(height), height - 0.5],
      [wallRadius(height) + 0.45, height - 0.3],
      [wallRadius(height) + 0.45, height + 0.3],
      [wallRadius(height), height + 0.5],
    ],
    64,
  )
const COURSE_GEOMETRIES = [course(9.5), course(19.5)]
const RING_GEOMETRY = lathe(
  [
    [wallRadius(WALL_HEIGHT), WALL_HEIGHT - 1.4],
    [RADIUS + 1.1, WALL_HEIGHT - 0.6],
    [RADIUS + 1.1, WALL_HEIGHT + 1.2],
    [0, WALL_HEIGHT + 1.2],
  ],
  64,
)

/** Two rings of arched windows; the lower one leaves room for the door. */
const ROWS = [
  { height: 12, turns: spread(10, 0.4) },
  { height: 22, turns: spread(10).map((turn) => turn + Math.PI / 10) },
] as const
const FRAME_GEOMETRIES = ROWS.map(({ height, turns }) => around(arched(3.4, 3.6, 0.4).translate(0, height - 0.3, -0.25), wallRadius(height), turns))
const PANE_GEOMETRIES = ROWS.map(({ height, turns }) => around(arched(2.6, 3.2, 0.5).translate(0, height, -0.25), wallRadius(height), turns))

/** The opening in the dome, measured round it, and how far up from the rim its lower shutter reaches. */
const SLIT = 0.5
const SHUTTER = 0.3
/** How steeply the telescope looks up. */
const ELEVATION = MathUtils.degToRad(48)

const DOOR_FRAME_GEOMETRY = arched(5.8, 5.6, 0.4)
const DOOR_GEOMETRY = arched(4.6, 5.2, 0.5)
const LANDING_GEOMETRY = step(4.6, PLINTH)
const STEP_GEOMETRY = step(6.4, PLINTH / 2)

const SIGN: LabelOptions = {
  width: 512,
  height: 192,
  lines: [{ text: '천문대', size: 120, weight: 800, color: '#fde68a' }],
}

/** The observatory. Solid: the tower and its doorstep cannot be walked through. */
export function Observatory() {
  const front = wallRadius(0)

  return (
    <RigidBody type="fixed" colliders={false} position={OBSERVATORY.position} rotation={[0, MathUtils.degToRad(OBSERVATORY.facingDeg), 0]}>
      <CylinderCollider args={[(RIM + 2) / 2, RADIUS + 1.6]} position={[0, (RIM + 2) / 2, 0]} />
      <CuboidCollider args={[4.6, PLINTH / 2, 2.4]} position={[0, PLINTH / 2, RADIUS + 3.6]} />

      <mesh geometry={PLINTH_GEOMETRY} castShadow receiveShadow>
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh geometry={LANDING_GEOMETRY} position={[0, 0, RADIUS + 1.6]} castShadow receiveShadow>
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh geometry={STEP_GEOMETRY} position={[0, 0, RADIUS + 1.6]} receiveShadow>
        <meshStandardMaterial color="#8a90a4" roughness={0.9} />
      </mesh>

      <mesh geometry={WALL_GEOMETRY} position={[0, PLINTH, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={WALL} roughness={0.85} />
      </mesh>
      {COURSE_GEOMETRIES.map((geometry, index) => (
        <mesh key={index} geometry={geometry} position={[0, PLINTH, 0]}>
          <meshStandardMaterial color={TRIM} roughness={0.8} />
        </mesh>
      ))}
      {FRAME_GEOMETRIES.map((geometry, index) => (
        <mesh key={index} geometry={geometry} position={[0, PLINTH, 0]}>
          <meshStandardMaterial color={DARK} roughness={0.6} />
        </mesh>
      ))}
      {PANE_GEOMETRIES.map((geometry, index) => (
        <mesh key={index} geometry={geometry} position={[0, PLINTH, 0]}>
          <meshStandardMaterial color={GLOW} emissive={GLOW} emissiveIntensity={0.9} />
        </mesh>
      ))}

      {/* the door, a lamp over it, and the name of the place */}
      <mesh geometry={DOOR_FRAME_GEOMETRY} position={[0, PLINTH, front - 0.25]}>
        <meshStandardMaterial color={DARK} roughness={0.6} />
      </mesh>
      <mesh geometry={DOOR_GEOMETRY} position={[0, PLINTH, front - 0.25]}>
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </mesh>
      <mesh position={[1.5, PLINTH + 3.2, front + 0.35]}>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color="#ffd84a" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, PLINTH + 12.2, wallRadius(12.2) + 0.1]}>
        <boxGeometry args={[8.4, 3.2, 0.8]} />
        <meshStandardMaterial color="#1b1f3b" roughness={0.7} />
      </mesh>
      <Label position={[0, PLINTH + 12.2, wallRadius(12.2) + 0.53]} size={[7.2, 2.7]} label={SIGN} transparent />

      {/* the ring the dome turns on */}
      <mesh geometry={RING_GEOMETRY} position={[0, PLINTH, 0]} castShadow>
        <meshStandardMaterial color={TRIM} roughness={0.7} />
      </mesh>

      {/* the dome, open toward +z from a little above its rim to its top; its inside is dark */}
      <group position={[0, RIM, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[DOME_RADIUS, 56, 20, Math.PI / 2 + SLIT / 2, Math.PI * 2 - SLIT, 0, Math.PI / 2]} />
          <meshStandardMaterial color={DOME} roughness={0.45} metalness={0.25} />
        </mesh>
        <mesh>
          <sphereGeometry args={[DOME_RADIUS, 8, 4, Math.PI / 2 - SLIT / 2, SLIT, Math.PI / 2 - SHUTTER, SHUTTER]} />
          <meshStandardMaterial color={DOME} roughness={0.45} metalness={0.25} />
        </mesh>
        <mesh>
          <sphereGeometry args={[DOME_RADIUS - 0.5, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#10131f" roughness={1} side={BackSide} />
        </mesh>
        {/* the edges of the opening, standing a little proud of the dome */}
        {[-1, 1].map((side) => (
          <mesh key={side} rotation={[0, -Math.PI / 2 + (side * SLIT) / 2, SHUTTER]}>
            <torusGeometry args={[DOME_RADIUS + 0.1, 0.45, 8, 32, Math.PI / 2 - SHUTTER]} />
            <meshStandardMaterial color={TRIM} roughness={0.6} />
          </mesh>
        ))}

        {/* the telescope: a white tube on a dark mount, its far end out in the open */}
        <group rotation={[Math.PI / 2 - ELEVATION, 0, 0]}>
          <mesh position={[0, 12.5, 0]} castShadow>
            <cylinderGeometry args={[2.3, 2.3, 21, 24]} />
            <meshStandardMaterial color="#f4f6fa" roughness={0.4} />
          </mesh>
          <mesh position={[0, 22.6, 0]}>
            <cylinderGeometry args={[2.6, 2.6, 1.6, 24]} />
            <meshStandardMaterial color={DARK} roughness={0.5} />
          </mesh>
          <mesh position={[0, 23.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.1, 24]} />
            <meshStandardMaterial color="#27306b" emissive="#5b7cff" emissiveIntensity={0.35} roughness={0.2} />
          </mesh>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[2.7, 2.7, 4, 24]} />
            <meshStandardMaterial color={DARK} roughness={0.5} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  )
}
