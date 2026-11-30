import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { Box3, Vector3, type Mesh, type Object3D } from 'three'
import type { Placement } from './placement'
import { legacyRotation } from './transforms'

export interface PlacedModel {
  /** A private copy of the model, already moved, turned and scaled into place. Render it with <primitive>. */
  object: Object3D
  /** Where the model really is: its origin is often far from its geometry. */
  center: Vector3
  size: Vector3
}

/**
 * Loads a model and puts a copy of it in place, measuring where it ended up. Use this instead of
 * <StaticModel> when something else (a click target, a box collider) must line up with the model.
 */
export function usePlacedModel(placement: Placement, castShadow = false): PlacedModel {
  const { scene } = useGLTF(placement.url)

  return useMemo(() => {
    const object = scene.clone(true)
    object.position.set(...placement.position)
    object.rotation.set(...legacyRotation(placement.rotationDeg))
    object.scale.setScalar(placement.scale ?? 1)
    object.traverse((child) => {
      if ((child as Mesh).isMesh) child.castShadow = castShadow
    })
    object.updateMatrixWorld(true)
    const box = new Box3().setFromObject(object)
    return { object, center: box.getCenter(new Vector3()), size: box.getSize(new Vector3()) }
  }, [scene, placement, castShadow])
}
