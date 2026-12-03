import { useAnimations, useGLTF } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, type Group, type Mesh } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Vec3 } from './placement'
import { putOn, type Wearable } from './wearable'

/** Where a character stands. Its model has its origin between its feet and looks toward +z. */
export interface CharacterSpot {
  url: string
  /** The ground under its feet. */
  position: Vec3
  /** Which way it looks: 0 is +z, 90 is +x. */
  facingDeg: number
  scale: number
}

/**
 * A rigged character standing in one place, playing its idle clip over and over. `wears` must be
 * the same array from one render to the next, or the character is built again.
 */
export function Character({ spot, castShadow = false, wears }: { spot: CharacterSpot; castShadow?: boolean; wears?: readonly Wearable[] }) {
  const group = useRef<Group>(null)
  const { scene, animations } = useGLTF(spot.url)

  // A copy with a skeleton of its own: the same file stands in the town and on the moon.
  const object = useMemo(() => {
    const copy = clone(scene)
    if (wears) putOn(copy, wears)
    copy.traverse((child) => {
      if ((child as Mesh).isMesh) child.castShadow = castShadow
    })
    return copy
  }, [scene, castShadow, wears])

  const { actions, names, mixer } = useAnimations(animations, group)
  const [x, , z] = spot.position

  useEffect(() => {
    const clip = names[0]
    const action = clip ? actions[clip] : null
    if (!action) return
    action.reset().play()
    // Each starts somewhere else in the loop, so neighbours do not breathe in step.
    mixer.update((Math.abs(x * 0.37 + z * 0.11) % 1) * action.getClip().duration)
    return () => {
      action.stop()
    }
  }, [actions, names, mixer, x, z])

  return (
    <group ref={group} position={spot.position} rotation={[0, MathUtils.degToRad(spot.facingDeg), 0]} scale={spot.scale}>
      <primitive object={object} />
    </group>
  )
}
