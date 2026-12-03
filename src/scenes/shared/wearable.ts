import { MathUtils, Vector3, type Object3D } from 'three'
import type { Vec3 } from './placement'

/**
 * Something a character has on or holds, such as a hat. It is built in code and fastened to one of
 * the character's bones, so that it moves as the bone moves.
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

const boneSize = new Vector3()

/** Fastens each thing to its bone in this copy of a character's model. A thing whose bone is missing is left off. */
export function putOn(model: Object3D, wears: readonly Wearable[]): void {
  model.updateMatrixWorld(true)
  for (const wearable of wears) {
    const bone = model.getObjectByName(wearable.bone)
    if (!bone) continue
    // Some skeletons are drawn a hundred times too small and enlarged by the node they hang from.
    // That is taken out again here, so that every thing is measured in the model's units.
    const enlarged = bone.getWorldScale(boneSize).x
    const thing = wearable.build()
    thing.position.set(...wearable.position).divideScalar(enlarged)
    const [x, y, z] = wearable.rotationDeg ?? [0, 0, 0]
    thing.rotation.set(MathUtils.degToRad(x), MathUtils.degToRad(y), MathUtils.degToRad(z))
    thing.scale.setScalar((wearable.scale ?? 1) / enlarged)
    bone.add(thing)
  }
}
