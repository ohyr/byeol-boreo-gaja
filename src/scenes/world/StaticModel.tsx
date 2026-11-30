import { useGLTF } from '@react-three/drei'
import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { useMemo } from 'react'
import type { Mesh } from 'three'
import { buildTrimesh, legacyRotation } from './transforms'
import { modelUrl, type Placement } from './world-data'

interface StaticModelProps {
  placement: Placement
  /** Builds a collider from the model's own triangles so the player cannot walk through it. */
  solid?: boolean
  castShadow?: boolean
  receiveShadow?: boolean
}

/** A model that never moves: ground, buildings, NPC bodies. */
export function StaticModel({ placement, solid = false, castShadow = false, receiveShadow = false }: StaticModelProps) {
  const { scene } = useGLTF(modelUrl(placement.file))
  const scale = placement.scale ?? 1

  // Clone so shadow flags and placement never leak into drei's cached copy of the file.
  const object = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((child) => {
      if ((child as Mesh).isMesh) {
        child.castShadow = castShadow
        child.receiveShadow = receiveShadow
      }
    })
    return clone
  }, [scene, castShadow, receiveShadow])

  const rotation = useMemo(() => legacyRotation(placement.rotationDeg), [placement.rotationDeg])
  const trimesh = useMemo(() => (solid ? buildTrimesh(object, scale) : null), [solid, object, scale])

  if (!trimesh) {
    return <primitive object={object} position={placement.position} rotation={rotation} scale={scale} />
  }

  return (
    <RigidBody type="fixed" colliders={false} position={placement.position} rotation={rotation}>
      <primitive object={object} scale={scale} />
      <TrimeshCollider args={[trimesh.vertices, trimesh.indices]} />
    </RigidBody>
  )
}
