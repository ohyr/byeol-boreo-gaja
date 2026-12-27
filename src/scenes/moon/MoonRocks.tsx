import { ConvexHullCollider, RigidBody } from '@react-three/rapier'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, Euler, Matrix3, Matrix4, Quaternion, Vector3, type InstancedMesh, type Material, type Mesh } from 'three'
import { useModel } from '@/scenes/shared/useModel'
import { ROCK_URL } from './layout'
import { groundAt, ROCKS, SOLID_ROCK_SIZE, type RockSpot } from './terrain'

// Boulders on the moon: one scanned stone, drawn many times over at different sizes and turned
// different ways. The big ones are solid.

/** A rock lies this deep in the dust, as a share of its length. */
const SUNK = 0.05

/**
 * The stone's shape as plain numbers, one unit long and standing on its origin. The file stores
 * it packed into whole numbers with the unpacking written on its node, so it is read through the
 * accessors and unpacked here.
 */
function unpacked(mesh: Mesh): BufferGeometry {
  mesh.updateWorldMatrix(true, false)
  const toWorld = mesh.matrixWorld
  const turn = new Matrix3().getNormalMatrix(toWorld)
  const source = mesh.geometry
  const position = source.getAttribute('position')
  const normal = source.getAttribute('normal')
  const uv = source.getAttribute('uv')
  const positions = new Float32Array(position.count * 3)
  const normals = new Float32Array(position.count * 3)
  const uvs = new Float32Array(position.count * 2)
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(toWorld).toArray(positions, i * 3)
    point.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize().toArray(normals, i * 3)
    uvs.set([uv.getX(i), uv.getY(i)], i * 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setIndex(source.getIndex())
  return geometry
}

/** Where a rock is, how it is turned and how big it is, as one matrix. */
function placed(rock: RockSpot): Matrix4 {
  const turned = new Quaternion().setFromEuler(new Euler(rock.tip, rock.turn, rock.tip * 0.6, 'YXZ'))
  const at = new Vector3(rock.x, groundAt(rock.x, rock.z) - rock.size * SUNK, rock.z)
  return new Matrix4().compose(at, turned, new Vector3(rock.size, rock.size, rock.size))
}

const MATRICES = ROCKS.map(placed)
const SOLID = ROCKS.map((rock, index) => ({ rock, matrix: MATRICES[index]! })).filter(({ rock }) => rock.size >= SOLID_ROCK_SIZE)

export function MoonRocks() {
  const { scene } = useModel(ROCK_URL)
  const instances = useRef<InstancedMesh>(null)

  const stone = useMemo(() => {
    let found: Mesh | null = null
    scene.traverse((child) => {
      if (!found && (child as Mesh).isMesh) found = child as Mesh
    })
    if (!found) throw new Error('the rock model has no mesh')
    const mesh = found as Mesh
    const geometry = unpacked(mesh)
    // Every twelfth corner is enough to wrap a collider round a boulder.
    const position = geometry.getAttribute('position')
    const outline: Vector3[] = []
    for (let i = 0; i < position.count; i += 12) outline.push(new Vector3().fromBufferAttribute(position, i))
    return { geometry, material: mesh.material as Material, outline }
  }, [scene])

  const hulls = useMemo(
    () =>
      SOLID.map(({ rock, matrix }) => {
        const points = new Float32Array(stone.outline.length * 3)
        const point = new Vector3()
        stone.outline.forEach((corner, index) => point.copy(corner).applyMatrix4(matrix).toArray(points, index * 3))
        return { key: `${rock.x} ${rock.z}`, points }
      }),
    [stone],
  )

  useLayoutEffect(() => {
    const mesh = instances.current
    if (!mesh) return
    MATRICES.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [stone])

  return (
    <>
      <instancedMesh ref={instances} args={[stone.geometry, stone.material, ROCKS.length]} />
      <RigidBody type="fixed" colliders={false}>
        {hulls.map((hull) => (
          <ConvexHullCollider key={hull.key} args={[hull.points]} />
        ))}
      </RigidBody>
    </>
  )
}
