import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type Mesh, type Object3D } from 'three'
import type { Vec3 } from './world-data'

/** Converts a rotation written for A-Frame (degrees, YXZ order) into three's default XYZ Euler angles. */
export function legacyRotation(degrees: Vec3 = [0, 0, 0]): [number, number, number] {
  const source = new Euler(
    MathUtils.degToRad(degrees[0]),
    MathUtils.degToRad(degrees[1]),
    MathUtils.degToRad(degrees[2]),
    'YXZ',
  )
  const result = new Euler().setFromQuaternion(new Quaternion().setFromEuler(source), 'XYZ')
  return [result.x, result.y, result.z]
}

export interface Trimesh {
  vertices: Float32Array
  indices: Uint32Array
}

/**
 * Flattens every mesh under `root` into one triangle soup, in the space of `root`'s parent with a
 * uniform `scale` applied. Read through the attribute accessors on purpose: the models are
 * meshopt-quantized, so the raw arrays hold normalized integers rather than positions.
 */
export function buildTrimesh(root: Object3D, scale = 1): Trimesh {
  const vertices: number[] = []
  const indices: number[] = []
  const toRoot = new Matrix4()
  const point = new Vector3()

  root.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return

    // Compose the transform from this mesh up to (not including) the root.
    toRoot.identity()
    for (let node: Object3D | null = mesh; node && node !== root; node = node.parent) {
      node.updateMatrix()
      toRoot.premultiply(node.matrix)
    }

    const position = mesh.geometry.getAttribute('position')
    const base = vertices.length / 3
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(toRoot).multiplyScalar(scale)
      vertices.push(point.x, point.y, point.z)
    }

    const index = mesh.geometry.getIndex()
    if (index) {
      for (let i = 0; i < index.count; i++) indices.push(base + index.getX(i))
    } else {
      for (let i = 0; i < position.count; i++) indices.push(base + i)
    }
  })

  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) }
}
