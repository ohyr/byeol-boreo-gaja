import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { MathUtils } from 'three'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import { useMuseumStore } from '@/store/museum'
import type { LiftSpot } from './layout'

// The lift is a dark cabinet with two metal doors, a lit sign over them and a call button beside
// them. It stands on its origin with the doors facing +z, and takes up the same room as the 2022
// one (about 3.7 wide, 6.6 tall, 3.2 deep).

const WIDTH = 3.66
const HEIGHT = 6.6
const DEPTH = 3.15
const FRONT = DEPTH / 2

const DOOR_WIDTH = 1.22
const DOOR_HEIGHT = 5.1
const DOOR_GAP = 0.05
/** The doorway: both doors and the gap between them. */
const OPENING = DOOR_WIDTH * 2 + DOOR_GAP

const CASING = '#353c54'
const TRIM = '#4d5573'
const AMBER = '#fbbf24'

function Door({ side }: { side: -1 | 1 }) {
  return (
    <mesh position={[side * (DOOR_WIDTH / 2 + DOOR_GAP / 2), DOOR_HEIGHT / 2 + 0.06, FRONT + 0.03]}>
      <boxGeometry args={[DOOR_WIDTH, DOOR_HEIGHT, 0.06]} />
      <meshStandardMaterial color="#c3c8d2" metalness={0.35} roughness={0.35} />
    </mesh>
  )
}

/** A lit triangle on the sign, pointing up (1) or down (-1). */
function Arrow({ x, pointing }: { x: number; pointing: -1 | 1 }) {
  return (
    <mesh position={[x, DOOR_HEIGHT + 0.78, FRONT + 0.055]} rotation={[0, 0, (pointing * Math.PI) / 2]}>
      <circleGeometry args={[0.14, 3]} />
      <meshBasicMaterial color={AMBER} toneMapped={false} />
    </mesh>
  )
}

/** The lift between the two floors. Click it, or walk up to it, to ride. */
export function Elevator({ spot }: { spot: LiftSpot }) {
  const activate = useMuseumStore((state) => state.activate)

  return (
    <RigidBody type="fixed" colliders={false} position={spot.position} rotation={[0, MathUtils.degToRad(spot.facingDeg), 0]}>
      <CuboidCollider args={[WIDTH / 2, HEIGHT / 2, DEPTH / 2]} position={[0, HEIGHT / 2, 0]} />

      <mesh position={[0, HEIGHT / 2, 0]}>
        <boxGeometry args={[WIDTH, HEIGHT, DEPTH]} />
        <meshStandardMaterial color={CASING} roughness={0.6} />
      </mesh>

      {/* the frame around the doorway, with the dark gap between the doors showing through */}
      <mesh position={[0, (DOOR_HEIGHT + 0.3) / 2, FRONT + 0.01]}>
        <boxGeometry args={[OPENING + 0.4, DOOR_HEIGHT + 0.3, 0.06]} />
        <meshStandardMaterial color={TRIM} roughness={0.5} />
      </mesh>
      <mesh position={[0, DOOR_HEIGHT / 2 + 0.06, FRONT + 0.035]}>
        <boxGeometry args={[DOOR_GAP + 0.02, DOOR_HEIGHT, 0.02]} />
        <meshStandardMaterial color="#0d1018" roughness={0.9} />
      </mesh>
      <Door side={-1} />
      <Door side={1} />

      {/* the sign over the doors: a down and an up arrow, flat against it */}
      <mesh position={[0, DOOR_HEIGHT + 0.78, FRONT + 0.02]}>
        <boxGeometry args={[1.5, 0.46, 0.06]} />
        <meshStandardMaterial color="#0d1018" roughness={0.4} />
      </mesh>
      <Arrow x={-0.3} pointing={-1} />
      <Arrow x={0.3} pointing={1} />

      {/* the call button */}
      <mesh position={[OPENING / 2 + 0.38, 2.9, FRONT + 0.02]}>
        <boxGeometry args={[0.26, 0.62, 0.05]} />
        <meshStandardMaterial color="#c3c8d2" metalness={0.35} roughness={0.35} />
      </mesh>
      <mesh position={[OPENING / 2 + 0.38, 2.98, FRONT + 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.04, 20]} />
        <meshStandardMaterial color={AMBER} emissive={AMBER} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>

      <ClickTarget position={[0, HEIGHT / 2, 0]} onActivate={() => activate('elevator')}>
        <boxGeometry args={[WIDTH + 0.4, HEIGHT, DEPTH + 0.4]} />
      </ClickTarget>
    </RigidBody>
  )
}
