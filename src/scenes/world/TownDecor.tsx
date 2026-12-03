import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, MathUtils, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'
import { GANTRY, LAMP_REACH, LAMPS, TREES, type LampSpot, type TreeSpot } from './town-decor'
import { heightAt, ROADS, WALK_Y } from './town-plan'

// Street lamps, trees and the sign over the main road, all built in code. Every lamp is the same
// few boxes and every tree the same few cones or balls, so each kind is merged into one mesh.

function merged(parts: BufferGeometry[]): BufferGeometry {
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  if (!geometry) throw new Error('nothing to merge')
  return geometry
}

/** Splits the faces apart so each is shaded flat, as low-poly leaves should be. */
function faceted(geometry: BufferGeometry): BufferGeometry {
  if (!geometry.index) return geometry
  const split = geometry.toNonIndexed()
  geometry.dispose()
  split.computeVertexNormals()
  return split
}

const LAMP_HEIGHT = 15

/** Puts a part of a lamp, modelled at the origin with its arm toward +z, where the lamp stands. */
const atLamp = (lamp: LampSpot, part: BufferGeometry) => part.rotateY(MathUtils.degToRad(lamp.facingDeg)).translate(lamp.x, heightAt(lamp.x, lamp.z), lamp.z)

const LAMP_GEOMETRY = merged(
  LAMPS.flatMap((lamp) => [
    atLamp(lamp, new CylinderGeometry(0.22, 0.36, LAMP_HEIGHT, 8).translate(0, LAMP_HEIGHT / 2, 0)),
    atLamp(lamp, new BoxGeometry(0.28, 0.28, LAMP_REACH).translate(0, LAMP_HEIGHT - 0.2, LAMP_REACH / 2)),
    atLamp(lamp, new BoxGeometry(1.3, 0.42, 2.4).translate(0, LAMP_HEIGHT - 0.3, LAMP_REACH)),
  ]),
)
/** The lit underside of every lamp. */
const GLOW_GEOMETRY = merged(LAMPS.map((lamp) => atLamp(lamp, new BoxGeometry(1, 0.14, 2).translate(0, LAMP_HEIGHT - 0.56, LAMP_REACH))))

/** Puts a part of a tree, modelled at the origin, where the tree stands, at its size and turned its way. */
const atTree = (tree: TreeSpot, part: BufferGeometry) =>
  part.scale(tree.scale, tree.scale, tree.scale).rotateY(tree.turn).translate(tree.x, heightAt(tree.x, tree.z), tree.z)

const TRUNK_HEIGHT = { pine: 3.4, round: 4.6 } as const

const TRUNK_GEOMETRY = merged(
  TREES.map((tree) => {
    const height = TRUNK_HEIGHT[tree.kind]
    return atTree(tree, new CylinderGeometry(0.32, 0.48, height, 6).translate(0, height / 2, 0))
  }),
)

/** A pointed tree: three cones, one over the other. */
const pine = (tree: TreeSpot) =>
  (
    [
      [3.3, 5.2, 5],
      [2.6, 4.6, 7.8],
      [1.8, 4, 10.4],
    ] as const
  ).map(([radius, height, y]) => atTree(tree, faceted(new ConeGeometry(radius, height, 7).translate(0, y, 0))))

/** A round tree: one big ball of leaves and two smaller ones beside it. */
const round = (tree: TreeSpot) =>
  (
    [
      [3.2, 0, 6.8, 0],
      [2.1, 1.4, 8.8, 0.5],
      [1.8, -1.5, 7.9, -0.8],
    ] as const
  ).map(([radius, x, y, z]) => atTree(tree, faceted(new IcosahedronGeometry(radius, 1).scale(1, 0.92, 1).translate(x, y, z))))

const PINE_GEOMETRY = merged(TREES.filter((tree) => tree.kind === 'pine').flatMap(pine))
const ROUND_GEOMETRY = merged(TREES.filter((tree) => tree.kind === 'round').flatMap(round))

/** The sign over the main road: how high its posts are, and where its two boards hang. */
const POST_HEIGHT = 27
const BOARD = { width: 21, height: 6.6, y: 22.4 } as const
const MAIN_ROAD = ROADS.find((road) => road.id === 'main')!.centre
const BOARD_OFFSET = 11.3

const board = (lines: LabelOptions['lines']): LabelOptions => ({ width: 1024, height: 322, background: '#0c5a36', lines })
/** People arrive south of the sign looking north, so the west block is on their left. */
const WEST_SIGN = board([
  { text: '←  인공위성 박물관', size: 92, weight: 800, color: '#ffffff' },
  { text: '별자리 운세 · 우주선', size: 68, weight: 600, color: '#dff3e6' },
])
const EAST_SIGN = board([
  { text: '천문대  →', size: 92, weight: 800, color: '#ffffff' },
  { text: '도서관', size: 68, weight: 600, color: '#dff3e6' },
])

function RoadSign() {
  const span = GANTRY.east - GANTRY.west
  const middle = (GANTRY.east + GANTRY.west) / 2

  return (
    <group position={[0, WALK_Y, GANTRY.z]}>
      {[GANTRY.west, GANTRY.east].map((x) => (
        <mesh key={x} position={[x, POST_HEIGHT / 2, 0]} castShadow>
          <cylinderGeometry args={[0.5, 0.7, POST_HEIGHT, 10]} />
          <meshStandardMaterial color="#8a909c" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
      {[BOARD.y - BOARD.height / 2 - 0.5, BOARD.y + BOARD.height / 2 + 0.5].map((y) => (
        <mesh key={y} position={[middle, y, 0]} castShadow>
          <boxGeometry args={[span, 0.7, 0.7]} />
          <meshStandardMaterial color="#8a909c" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
      {[
        { x: MAIN_ROAD - BOARD_OFFSET, sign: WEST_SIGN },
        { x: MAIN_ROAD + BOARD_OFFSET, sign: EAST_SIGN },
      ].map(({ x, sign }) => (
        <group key={x} position={[x, BOARD.y, 0.5]}>
          {/* a white rim behind the green board, which faces the people arriving */}
          <mesh castShadow>
            <boxGeometry args={[BOARD.width + 0.7, BOARD.height + 0.7, 0.4]} />
            <meshStandardMaterial color="#e8ebef" roughness={0.7} />
          </mesh>
          <Label position={[0, 0, 0.22]} size={[BOARD.width, BOARD.height]} label={sign} />
        </group>
      ))}
    </group>
  )
}

/** Everything that stands on the town's ground besides the buildings. Posts and trunks are solid. */
export function TownDecor() {
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {LAMPS.map((lamp) => (
          <CylinderCollider key={`lamp ${lamp.x} ${lamp.z}`} args={[LAMP_HEIGHT / 2, 0.4]} position={[lamp.x, heightAt(lamp.x, lamp.z) + LAMP_HEIGHT / 2, lamp.z]} />
        ))}
        {TREES.map((tree) => (
          <CylinderCollider key={`tree ${tree.x} ${tree.z}`} args={[3, 0.6 * tree.scale]} position={[tree.x, heightAt(tree.x, tree.z) + 3, tree.z]} />
        ))}
        {[GANTRY.west, GANTRY.east].map((x) => (
          <CylinderCollider key={`post ${x}`} args={[POST_HEIGHT / 2, 0.7]} position={[x, WALK_Y + POST_HEIGHT / 2, GANTRY.z]} />
        ))}
      </RigidBody>

      <mesh geometry={LAMP_GEOMETRY} castShadow>
        <meshStandardMaterial color="#2c303b" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh geometry={GLOW_GEOMETRY}>
        <meshBasicMaterial color="#ffe2b0" toneMapped={false} />
      </mesh>
      <mesh geometry={TRUNK_GEOMETRY} castShadow>
        <meshStandardMaterial color="#5a4433" roughness={0.9} />
      </mesh>
      <mesh geometry={PINE_GEOMETRY} castShadow receiveShadow>
        <meshStandardMaterial color="#2b7458" roughness={0.9} />
      </mesh>
      <mesh geometry={ROUND_GEOMETRY} castShadow receiveShadow>
        <meshStandardMaterial color="#44904f" roughness={0.9} />
      </mesh>
      <RoadSign />
    </>
  )
}
