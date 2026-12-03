import { useGLTF } from '@react-three/drei'
import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { useMemo } from 'react'
import { Group, MathUtils, type Mesh } from 'three'
import { SHUTTLE_URL, type ShuttleSpot } from './shuttle-spot'
import { buildTrimesh } from './transforms'

// The orbiter is NASA's model, which is in its launch trim: no landing gear. The three legs it
// stands on are built here. Everything below is in metres, in the ship's own space: nose toward
// +z, the ground at y = 0.

/** How far the belly is off the ground. */
const CLEARANCE = 1.9

const STRUT = '#b4b8c0'
const TYRE = '#1b1c1f'

interface Leg {
  x: number
  z: number
  /** Radius of its two wheels. */
  wheel: number
  /** How far above the belly line the strut ends, so that its top is hidden inside the hull or the wing. */
  reach: number
}

/** One under the nose, one under the root of each wing. */
const LEGS: readonly Leg[] = [
  { x: 0, z: 12.5, wheel: 0.42, reach: 0.5 },
  { x: 3.6, z: -4.5, wheel: 0.57, reach: 1.1 },
  { x: -3.6, z: -4.5, wheel: 0.57, reach: 1.1 },
]

function LandingLeg({ leg, castShadow }: { leg: Leg; castShadow: boolean }) {
  // The strut runs from the axle up into the ship.
  const strut = CLEARANCE + leg.reach - leg.wheel

  return (
    <group position={[leg.x, 0, leg.z]}>
      <mesh position={[0, leg.wheel + strut / 2, 0]} castShadow={castShadow}>
        <cylinderGeometry args={[0.14, 0.18, strut, 12]} />
        <meshStandardMaterial color={STRUT} metalness={0.5} roughness={0.45} />
      </mesh>
      <mesh position={[0, leg.wheel, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 1, 10]} />
        <meshStandardMaterial color={STRUT} metalness={0.5} roughness={0.45} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.42, leg.wheel, 0]} rotation={[0, 0, Math.PI / 2]} castShadow={castShadow}>
          <cylinderGeometry args={[leg.wheel, leg.wheel, 0.36, 20]} />
          <meshStandardMaterial color={TYRE} roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

interface ShuttleProps {
  spot: ShuttleSpot
  castShadow?: boolean
  receiveShadow?: boolean
}

/** The space shuttle, parked on its landing gear. Solid: the hull cannot be walked through. */
export function Shuttle({ spot, castShadow = false, receiveShadow = false }: ShuttleProps) {
  const { scene } = useGLTF(SHUTTLE_URL)

  // A private copy of the hull, lifted onto its legs.
  const craft = useMemo(() => {
    const hull = scene.clone(true)
    hull.position.y = CLEARANCE
    hull.traverse((child) => {
      if ((child as Mesh).isMesh) {
        child.castShadow = castShadow
        child.receiveShadow = receiveShadow
      }
    })
    return new Group().add(hull)
  }, [scene, castShadow, receiveShadow])

  const trimesh = useMemo(() => buildTrimesh(craft, spot.scale), [craft, spot.scale])

  return (
    <RigidBody type="fixed" colliders={false} position={spot.position} rotation={[0, MathUtils.degToRad(spot.facingDeg), 0]}>
      <group scale={spot.scale}>
        <primitive object={craft} />
        {LEGS.map((leg) => (
          <LandingLeg key={`${leg.x} ${leg.z}`} leg={leg} castShadow={castShadow} />
        ))}
      </group>
      <TrimeshCollider args={[trimesh.vertices, trimesh.indices]} />
    </RigidBody>
  )
}
