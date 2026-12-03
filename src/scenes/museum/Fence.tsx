import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { LatheGeometry, QuadraticBezierCurve3, TubeGeometry, Vector2, Vector3 } from 'three'
import type { Vec3 } from '@/scenes/shared/placement'

// A rope barrier: two posts and a rope hanging between them. It runs along z and stands on the
// origin, and takes up the same room as the 2022 one (about 3.4 long, 1.6 tall, 0.7 wide).

const LENGTH = 3.42
const HEIGHT = 1.62
const WIDTH = 0.7
/** How far each post stands from the middle. */
const POST_OFFSET = LENGTH / 2 - WIDTH / 2
const ROPE_HEIGHT = 1.38

/** A post turned on a lathe: a wide foot, a thin pole, a collar where the rope hooks on, a ball on top. */
const POST = new LatheGeometry(
  (
    [
      [0, 0],
      [0.35, 0],
      [0.35, 0.04],
      [0.14, 0.1],
      [0.07, 0.16],
      [0.07, 1.33],
      [0.11, 1.35],
      [0.11, 1.41],
      [0.07, 1.43],
      [0.06, 1.46],
      [0.1, 1.5],
      [0.11, 1.54],
      [0.08, 1.6],
      [0, HEIGHT],
    ] as const
  ).map(([radius, y]) => new Vector2(radius, y)),
  20,
)

const ROPE = new TubeGeometry(
  new QuadraticBezierCurve3(
    new Vector3(0, ROPE_HEIGHT, -POST_OFFSET + 0.1),
    new Vector3(0, ROPE_HEIGHT - 0.55, 0),
    new Vector3(0, ROPE_HEIGHT, POST_OFFSET - 0.1),
  ),
  20,
  0.06,
  8,
)

function Post({ z }: { z: number }) {
  return (
    <mesh geometry={POST} position={[0, 0, z]}>
      <meshStandardMaterial color="#b9bdc8" metalness={0.3} roughness={0.3} emissive="#33363f" />
    </mesh>
  )
}

/** A rope barrier beside an exhibit. Solid, so exhibits cannot be walked through. */
export function Fence({ position }: { position: Vec3 }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[WIDTH / 2, HEIGHT / 2, LENGTH / 2]} position={[0, HEIGHT / 2, 0]} />
      <Post z={-POST_OFFSET} />
      <Post z={POST_OFFSET} />
      <mesh geometry={ROPE}>
        <meshStandardMaterial color="#c0291c" roughness={0.6} />
      </mesh>
    </RigidBody>
  )
}
