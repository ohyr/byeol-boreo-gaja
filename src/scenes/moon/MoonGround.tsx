import { useTexture } from '@react-three/drei'
import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { BufferAttribute, BufferGeometry, RepeatWrapping, SRGBColorSpace, Vector2 } from 'three'
import { DUST_TEXTURES } from './layout'
import { groundAt, shadeAt, TERRAIN_HALF } from './terrain'

// The moon's ground, built from the formula in `terrain.ts`: one sheet of triangles, fine where
// the player walks and coarse toward the horizon. Its dust is a photographed texture tiled over
// it; the mottling and the pale crater rims are painted into the corners of the triangles.

/** Squares along each side of the sheet. */
const SEGMENTS = 240
/** One tile of the dust texture covers this many units. */
const TILE = 58
/** The tiles lie askew, so their edges never line up with the rows of flags. */
const ASKEW = 0.47

/** Where a line of the grid lies: lines are close together in the middle and far apart at the edges. */
function line(index: number): number {
  const u = (index / SEGMENTS) * 2 - 1
  return TERRAIN_HALF * (0.28 * u + 0.72 * u * u * u)
}

const SURFACE = (() => {
  const side = SEGMENTS + 1
  const positions = new Float32Array(side * side * 3)
  const uvs = new Float32Array(side * side * 2)
  const colors = new Float32Array(side * side * 3)
  const cos = Math.cos(ASKEW)
  const sin = Math.sin(ASKEW)
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const at = j * side + i
      const x = line(i)
      const z = line(j)
      positions.set([x, groundAt(x, z), z], at * 3)
      uvs.set([(x * cos - z * sin) / TILE, (x * sin + z * cos) / TILE], at * 2)
      const shade = Math.min(1.4, Math.max(0.55, shadeAt(x, z)))
      colors.set([shade, shade, shade], at * 3)
    }
  }
  const indices = new Uint32Array(SEGMENTS * SEGMENTS * 6)
  for (let j = 0; j < SEGMENTS; j++) {
    for (let i = 0; i < SEGMENTS; i++) {
      const corner = j * side + i
      // two triangles, both facing up
      indices.set([corner, corner + side, corner + 1, corner + 1, corner + side, corner + side + 1], (j * SEGMENTS + i) * 6)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setIndex(new BufferAttribute(indices, 1))
  geometry.computeVertexNormals()
  return { geometry, positions, indices }
})()

const GRAIN = new Vector2(1.6, 1.6)
/** The photographed dust is a warm brown-grey; this cools it a little toward the grey of the moon. */
const TINT = '#e9edf5'

/** The ground of the moon. Solid, and exactly the shape that is drawn. */
export function MoonGround() {
  const [color, normal] = useTexture([DUST_TEXTURES.color, DUST_TEXTURES.normal], (loaded) => {
    for (const texture of loaded) {
      texture.wrapS = RepeatWrapping
      texture.wrapT = RepeatWrapping
      texture.anisotropy = 8
    }
    loaded[0]!.colorSpace = SRGBColorSpace
  })

  return (
    <RigidBody type="fixed" colliders={false}>
      <TrimeshCollider args={[SURFACE.positions, SURFACE.indices]} />
      <mesh geometry={SURFACE.geometry}>
        <meshStandardMaterial color={TINT} map={color} normalMap={normal} normalScale={GRAIN} vertexColors roughness={0.96} metalness={0} />
      </mesh>
    </RigidBody>
  )
}
