import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { DirectionalLight } from 'three'
import { playerPosition } from './player-state'

const SHADOW_RANGE = 95

/** Moonlight with a shadow frustum that travels with the player, plus soft fill from the sky. */
export function Lights() {
  const moon = useRef<DirectionalLight>(null)

  useFrame(() => {
    const light = moon.current
    if (!light) return
    light.position.set(playerPosition.x + 70, playerPosition.y + 120, playerPosition.z + 55)
    light.target.position.copy(playerPosition)
    light.target.updateMatrixWorld()
  })

  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#a9bcff', '#232532', 1.2]} />
      <directionalLight
        ref={moon}
        castShadow
        color="#fff3e0"
        intensity={2.6}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.5}
      >
        <orthographicCamera attach="shadow-camera" args={[-SHADOW_RANGE, SHADOW_RANGE, SHADOW_RANGE, -SHADOW_RANGE, 1, 420]} />
      </directionalLight>
    </>
  )
}
