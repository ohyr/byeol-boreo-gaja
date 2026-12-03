import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { CylinderGeometry, ExtrudeGeometry, LatheGeometry, MathUtils, Shape, Vector2 } from 'three'
import { WITCH_HOUSE } from './world-data'

// The fortune teller's house, built in code: a round tower under a crooked witch's hat of a roof,
// with a gold star on its tip, a moon over the door and two lit windows. It stands on its origin
// (the pavement) with the door facing +z.

const BASE_RADIUS = 11
const BASE_HEIGHT = 1.2
const WALL_HEIGHT = 10
/** Where the roof starts. */
const EAVES = BASE_HEIGHT + WALL_HEIGHT
/** Height of the roof up to where its tip bends over. */
const ROOF_HEIGHT = 14.5

const STONE = '#9aa0b3'
const WALL = '#f3d4ea'
const PURPLE = '#56308f'
const DEEP_PURPLE = '#3b1f66'
const GOLD = '#ffd84a'
const WOOD = '#7b4a2a'
const GLOW = '#ffd98a'

/** The wall leans in a little: its radius at a height above the base. */
const wallRadius = (height: number) => 10 - 0.06 * height

const lathe = (profile: readonly (readonly [radius: number, y: number])[], segments = 40) =>
  new LatheGeometry(
    profile.map(([radius, y]) => new Vector2(radius, y)),
    segments,
  )

const WALL_GEOMETRY = lathe([
  [0, 0],
  [wallRadius(0), 0],
  [wallRadius(WALL_HEIGHT), WALL_HEIGHT],
  [0, WALL_HEIGHT],
])

/** The hat: a wide brim, then a cone that draws in as it rises. */
const ROOF_GEOMETRY = lathe([
  [0, 0],
  [12.4, 0],
  [12.4, 0.45],
  [9.6, 1.6],
  [7.2, 4.2],
  [5, 7.4],
  [3.2, 10.6],
  [1.9, 13.2],
  [1.4, ROOF_HEIGHT],
  [0, ROOF_HEIGHT],
])

/** The tip of the hat, standing on its own origin so it can be tipped over. */
const TIP_GEOMETRY = lathe(
  [
    [0, -0.6],
    [1.4, -0.6],
    [1.4, 0],
    [0.75, 2.6],
    [0, 4.8],
  ],
  24,
)

/** Half a disc lying flat, its straight edge on the x axis and its round side toward +z: a doorstep. */
const step = (radius: number, height: number) =>
  new CylinderGeometry(radius, radius, height, 28, 1, false, -Math.PI / 2, Math.PI).translate(0, height / 2, 0)

const LANDING_GEOMETRY = step(3.4, BASE_HEIGHT)
const STEP_GEOMETRY = step(5, BASE_HEIGHT / 2)

/** A door with a round top, standing on the origin and facing +z. */
function arched(width: number, straight: number, depth: number): ExtrudeGeometry {
  const outline = new Shape()
  outline.moveTo(-width / 2, 0)
  outline.lineTo(width / 2, 0)
  outline.lineTo(width / 2, straight)
  outline.absarc(0, straight, width / 2, 0, Math.PI, false)
  outline.lineTo(-width / 2, 0)
  return new ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 16 })
}

const DOOR_GEOMETRY = arched(3.6, 4.2, 0.5)
const DOOR_FRAME_GEOMETRY = arched(4.7, 4.3, 0.35)

function starShape(radius: number, depth: number): ExtrudeGeometry {
  const outline = new Shape()
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i / 10) * Math.PI * 2
    const r = i % 2 === 0 ? radius : radius * 0.46
    if (i === 0) outline.moveTo(Math.cos(angle) * r, Math.sin(angle) * r)
    else outline.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
  }
  outline.closePath()
  return new ExtrudeGeometry(outline, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
}

const STAR_GEOMETRY = starShape(1.7, 0.5)

/** A round window in the wall, lit from inside. `turn` is how far round the wall it is from the door. */
function Window({ turn }: { turn: number }) {
  const height = 5.4
  return (
    <group rotation={[0, turn, 0]} position={[0, BASE_HEIGHT + height, 0]}>
      <group position={[0, 0, wallRadius(height)]}>
        <mesh castShadow>
          <torusGeometry args={[1.5, 0.28, 10, 28]} />
          <meshStandardMaterial color={PURPLE} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <circleGeometry args={[1.5, 28]} />
          <meshStandardMaterial color={GLOW} emissive={GLOW} emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[3, 0.18, 0.14]} />
          <meshStandardMaterial color={PURPLE} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[0.18, 3, 0.14]} />
          <meshStandardMaterial color={PURPLE} roughness={0.6} />
        </mesh>
      </group>
    </group>
  )
}

/** A round bush beside the steps. */
function Bush({ x }: { x: number }) {
  return (
    <mesh position={[x, 1.5, BASE_RADIUS + 0.2]} scale={[1, 0.82, 1]} castShadow receiveShadow>
      <sphereGeometry args={[2.1, 20, 14]} />
      <meshStandardMaterial color="#3d9a57" roughness={0.9} />
    </mesh>
  )
}

/** The house of the star-sign fortune teller. Solid: the tower and its doorstep cannot be walked through. */
export function WitchHouse() {
  const front = wallRadius(0)

  return (
    <RigidBody type="fixed" colliders={false} position={WITCH_HOUSE.position} rotation={[0, MathUtils.degToRad(WITCH_HOUSE.facingDeg), 0]}>
      <CylinderCollider args={[(EAVES + 2) / 2, BASE_RADIUS]} position={[0, (EAVES + 2) / 2, 0]} />
      <CuboidCollider args={[5, 1, 2.5]} position={[0, 1, BASE_RADIUS + 2.1]} />

      {/* stone base, with the landing and a step in front of the door */}
      <mesh position={[0, BASE_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[BASE_RADIUS, BASE_RADIUS + 0.3, BASE_HEIGHT, 40]} />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh geometry={LANDING_GEOMETRY} position={[0, 0, BASE_RADIUS - 0.4]} castShadow receiveShadow>
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh geometry={STEP_GEOMETRY} position={[0, 0, BASE_RADIUS - 0.4]} receiveShadow>
        <meshStandardMaterial color="#8a90a4" roughness={0.9} />
      </mesh>

      <mesh geometry={WALL_GEOMETRY} position={[0, BASE_HEIGHT, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={WALL} roughness={0.85} />
      </mesh>

      {/* the door, a moon over it, and a window on each side */}
      <mesh geometry={DOOR_FRAME_GEOMETRY} position={[0, BASE_HEIGHT, front - 0.3]}>
        <meshStandardMaterial color={PURPLE} roughness={0.6} />
      </mesh>
      <mesh geometry={DOOR_GEOMETRY} position={[0, BASE_HEIGHT, front - 0.3]}>
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </mesh>
      <mesh position={[1.15, BASE_HEIGHT + 2.7, front + 0.3]}>
        <sphereGeometry args={[0.24, 12, 10]} />
        <meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, BASE_HEIGHT + 8.2, wallRadius(8.2) + 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.15, 1.15, 0.3, 28]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.35} roughness={0.4} />
      </mesh>
      {/* a disc of the wall's colour over one side of the gold one leaves a crescent */}
      <mesh position={[0.5, BASE_HEIGHT + 8.4, wallRadius(8.2) + 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.98, 0.98, 0.3, 28]} />
        <meshStandardMaterial color={WALL} roughness={0.85} />
      </mesh>
      <Window turn={0.8} />
      <Window turn={-0.8} />

      {/* the hat */}
      <mesh geometry={ROOF_GEOMETRY} position={[0, EAVES, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={PURPLE} roughness={0.75} />
      </mesh>
      <mesh position={[0, EAVES + 1.95, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[9.05, 0.5, 10, 48]} />
        <meshStandardMaterial color={GOLD} roughness={0.5} />
      </mesh>
      <group position={[0, EAVES + ROOF_HEIGHT, 0]} rotation={[0, 0, -0.55]}>
        <mesh castShadow>
          <sphereGeometry args={[1.4, 20, 14]} />
          <meshStandardMaterial color={PURPLE} roughness={0.75} />
        </mesh>
        <mesh geometry={TIP_GEOMETRY} position={[0, 0.5, 0]} castShadow>
          <meshStandardMaterial color={PURPLE} roughness={0.75} />
        </mesh>
        <mesh geometry={STAR_GEOMETRY} position={[0, 6.4, 0]} rotation={[0, 0, 0.55]} castShadow>
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* a chimney leaning out of the back of the hat */}
      <group position={[-5.2, EAVES + 6.6, -4.6]} rotation={[0.1, 0, 0.12]}>
        <mesh castShadow>
          <boxGeometry args={[1.8, 6, 1.8]} />
          <meshStandardMaterial color="#a8503a" roughness={0.9} />
        </mesh>
        <mesh position={[0, 3.2, 0]} castShadow>
          <boxGeometry args={[2.4, 0.55, 2.4]} />
          <meshStandardMaterial color={DEEP_PURPLE} roughness={0.8} />
        </mesh>
      </group>

      <Bush x={-6.6} />
      <Bush x={6.6} />
    </RigidBody>
  )
}
