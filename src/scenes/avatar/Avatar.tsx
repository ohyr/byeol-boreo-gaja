import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import type { Group, Mesh } from 'three'

export interface AvatarMotion {
  /** 0 standing, 1 walking, above 1 running. */
  speed: number
  grounded: boolean
}

interface AvatarProps {
  motion: RefObject<AvatarMotion>
  scarfColor?: string
}

const BODY = '#f6f3ea'
const INK = '#1b1f33'

/**
 * Stand-in player character: the little white mascot from the project's logo, built from
 * primitives. Origin at the feet, facing +Z. It is animated procedurally, so no clips are needed.
 */
export function Avatar({ motion, scarfColor = '#f5c518' }: AvatarProps) {
  const body = useRef<Group>(null)
  const leftFoot = useRef<Mesh>(null)
  const rightFoot = useRef<Mesh>(null)
  const star = useRef<Mesh>(null)
  const stride = useRef(0)
  const blend = useRef(0)
  const time = useRef(0)

  useFrame((_, delta) => {
    const { speed, grounded } = motion.current
    time.current += delta
    // Ease in and out of the walk so stopping does not snap the pose.
    blend.current += (Math.min(speed, 1) - blend.current) * Math.min(1, delta * 10)
    stride.current += delta * (7 + speed * 4) * (speed > 0 ? 1 : 0)

    const walk = blend.current
    const swing = Math.sin(stride.current)
    if (body.current) {
      body.current.position.y = Math.abs(Math.cos(stride.current)) * 0.14 * walk + Math.sin(time.current * 2) * 0.04
      body.current.rotation.x = 0.1 * walk * Math.min(speed, 1.6) + (grounded ? 0 : -0.18)
      body.current.rotation.z = swing * 0.05 * walk
    }
    if (leftFoot.current && rightFoot.current) {
      leftFoot.current.position.z = 0.1 + swing * 0.55 * walk
      rightFoot.current.position.z = 0.1 - swing * 0.55 * walk
      leftFoot.current.position.y = 0.3 + Math.max(0, Math.cos(stride.current)) * 0.28 * walk
      rightFoot.current.position.y = 0.3 + Math.max(0, -Math.cos(stride.current)) * 0.28 * walk
    }
    if (star.current) {
      star.current.rotation.y += delta * 1.6
      star.current.position.y = 4.75 + Math.sin(time.current * 2.4) * 0.12
    }
  })

  return (
    <group>
      <group ref={body}>
        <mesh position={[0, 2.3, 0]} scale={[1.25, 1.55, 1.15]} castShadow>
          <sphereGeometry args={[1, 32, 24]} />
          <meshStandardMaterial color={BODY} roughness={0.55} />
        </mesh>
        {/* eyes */}
        <mesh position={[-0.4, 2.8, 1.0]}>
          <sphereGeometry args={[0.13, 16, 12]} />
          <meshBasicMaterial color={INK} />
        </mesh>
        <mesh position={[0.4, 2.8, 1.0]}>
          <sphereGeometry args={[0.13, 16, 12]} />
          <meshBasicMaterial color={INK} />
        </mesh>
        {/* scarf with a tail hanging at the back */}
        <mesh position={[0, 1.75, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[1.13, 0.2, 12, 32]} />
          <meshStandardMaterial color={scarfColor} roughness={0.75} />
        </mesh>
        <mesh position={[0.7, 1.25, -0.85]} rotation={[0.25, 0, 0.2]} castShadow>
          <boxGeometry args={[0.36, 0.95, 0.14]} />
          <meshStandardMaterial color={scarfColor} roughness={0.75} />
        </mesh>
      </group>
      <mesh ref={leftFoot} position={[-0.5, 0.3, 0.1]} scale={[0.42, 0.3, 0.55]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={BODY} roughness={0.6} />
      </mesh>
      <mesh ref={rightFoot} position={[0.5, 0.3, 0.1]} scale={[0.42, 0.3, 0.55]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={BODY} roughness={0.6} />
      </mesh>
      {/* the star it came to see */}
      <mesh ref={star} position={[0, 4.75, 0]}>
        <octahedronGeometry args={[0.36, 0]} />
        <meshStandardMaterial color="#ffd84a" emissive="#ffb300" emissiveIntensity={1.4} roughness={0.3} />
      </mesh>
    </group>
  )
}
