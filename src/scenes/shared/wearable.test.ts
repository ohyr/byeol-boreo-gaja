import { Bone, Group, Object3D, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { putOn } from './wearable'

/** A model with one bone 1.5 up, under a node that enlarges its skeleton `enlarged` times. */
function modelWith(enlarged: number) {
  const bone = new Bone()
  bone.name = 'Head'
  bone.position.set(0, 1.5 / enlarged, 0)
  const armature = new Group().add(bone)
  armature.scale.setScalar(enlarged)
  return { model: new Group().add(armature), bone }
}

describe('putOn', () => {
  it.each([1, 100])('measures in the units of the model when the skeleton is enlarged %i times', (enlarged) => {
    const { model, bone } = modelWith(enlarged)
    const thing = new Object3D()
    putOn(model, [{ bone: 'Head', position: [0.1, 0.2, 0], scale: 2, build: () => thing }])
    model.updateMatrixWorld(true)

    expect(thing.parent).toBe(bone)
    const at = thing.getWorldPosition(new Vector3())
    expect(at.x).toBeCloseTo(0.1)
    expect(at.y).toBeCloseTo(1.7)
    expect(thing.getWorldScale(new Vector3()).x).toBeCloseTo(2)
  })

  it('turns the thing about the axes of its bone', () => {
    const { model } = modelWith(1)
    const thing = new Object3D()
    putOn(model, [{ bone: 'Head', position: [0, 0, 0], rotationDeg: [0, 90, 0], build: () => thing }])
    expect(thing.rotation.y).toBeCloseTo(Math.PI / 2)
  })

  it('leaves off a thing whose bone the model does not have', () => {
    const { model } = modelWith(1)
    const thing = new Object3D()
    putOn(model, [{ bone: 'Tail', position: [0, 0, 0], build: () => thing }])
    expect(thing.parent).toBeNull()
  })
})
