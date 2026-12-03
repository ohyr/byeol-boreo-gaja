import { useAnimations, useGLTF } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, type Group, type Mesh, type Object3D } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Vec3 } from './placement'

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
 * Something a character has on, such as a hat. It is built in code and fastened to one of the
 * character's bones, so that it moves as the bone moves.
 */
export interface Wearable {
  /** The bone it is fastened to. The loader drops the dots from names: "Ear1.L" is "Ear1L". */
  bone: string
  /** Where it sits, measured from the bone along the bone's own axes, in the model's units. */
  position: Vec3
  /** How it is turned about those axes. */
  rotationDeg?: Vec3
  scale?: number
  /** Builds the thing about its own origin. Called once for every character that has it on. */
  build: () => Object3D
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
    for (const wearable of wears ?? []) {
      const bone = copy.getObjectByName(wearable.bone)
      if (!bone) continue
      const thing = wearable.build()
      thing.position.set(...wearable.position)
      const [x, y, z] = wearable.rotationDeg ?? [0, 0, 0]
      thing.rotation.set(MathUtils.degToRad(x), MathUtils.degToRad(y), MathUtils.degToRad(z))
      thing.scale.setScalar(wearable.scale ?? 1)
      bone.add(thing)
    }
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
