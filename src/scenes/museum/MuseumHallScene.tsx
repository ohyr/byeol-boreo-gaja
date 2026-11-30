import { Stars, useGLTF } from '@react-three/drei'
import { CuboidCollider, Physics, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { Suspense, useMemo } from 'react'
import { CylinderGeometry, Vector3 } from 'three'
import { TELESCOPE_BY_ID } from '@/data/telescopes'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'
import type { Placement } from '@/scenes/shared/placement'
import { Player } from '@/scenes/shared/Player'
import type { ProximityPoint } from '@/scenes/shared/proximity'
import { ProximityWatcher } from '@/scenes/shared/ProximityWatcher'
import { SceneCanvas } from '@/scenes/shared/SceneCanvas'
import { SceneReady } from '@/scenes/shared/SceneReady'
import { StaticModel } from '@/scenes/shared/StaticModel'
import { usePlacedModel } from '@/scenes/shared/usePlacedModel'
import { museumPaused, useMuseumStore, type MuseumTarget } from '@/store/museum'
import { Elevator } from './Elevator'
import {
  EXHIBITS,
  EXIT_SIGN,
  FENCES,
  HALL_DOOR,
  HALL_ELEVATOR,
  HALL_LIFT_SPAWN,
  HALL_LIFT_YAW,
  HALL_RADIUS,
  HALL_SPAWN,
  MUSEUM_MODEL_URLS,
  MUSEUM_PLAYER_SCALE,
  type Exhibit,
} from './layout'

/** The player's position on this floor. */
const position = new Vector3()

const PLATE_LABELS: Readonly<Record<string, LabelOptions>> = Object.fromEntries(
  EXHIBITS.map((exhibit) => {
    const telescope = TELESCOPE_BY_ID[exhibit.id]
    return [
      exhibit.id,
      {
        width: Math.round(exhibit.plate.width * 256),
        height: 256,
        background: '#e5e7eb',
        lines: [
          { text: telescope.name, size: 62, weight: 800 },
          { text: telescope.englishName, size: 36, color: '#4b5563' },
        ],
      },
    ]
  }),
)

const DOOR_LABEL: LabelOptions = {
  width: 768,
  height: 192,
  lines: [{ text: '월드로 나가기', size: 92, weight: 800, color: '#fef3c7' }],
}

const POINTS: readonly ProximityPoint[] = [
  // Each telescope can be read from its name plate or from right underneath it.
  ...EXHIBITS.flatMap((exhibit) => [
    { id: `telescope:${exhibit.id}`, x: exhibit.plate.position[0], z: exhibit.plate.position[2], radius: 6 },
    { id: `telescope:${exhibit.id}`, x: exhibit.model.position[0], z: exhibit.model.position[2], radius: 7 },
  ]),
  { id: 'exit', x: HALL_DOOR[0], z: HALL_DOOR[2] - 1, radius: 5 },
  // The lift stands at -35, 35; its doors look at the middle of the hall.
  { id: 'elevator', x: -32.5, z: 32.5, radius: 7 },
]

const setNear = (id: string | null) => useMuseumStore.getState().setNear(id as MuseumTarget | null)

function TelescopeExhibit({ exhibit }: { exhibit: Exhibit }) {
  const { object, center, size } = usePlacedModel(exhibit.model)
  const activate = useMuseumStore((state) => state.activate)
  const open = () => activate(`telescope:${exhibit.id}`)
  const label = PLATE_LABELS[exhibit.id]

  return (
    <>
      <primitive object={object} />
      <ClickTarget position={[center.x, center.y, center.z]} onActivate={open}>
        <sphereGeometry args={[Math.max(size.x, size.y, size.z) / 2, 12, 8]} />
      </ClickTarget>
      {/* a ring on the floor under the telescope, so it is easy to find from across the hall */}
      <mesh position={[center.x, 0.02, center.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.2, 3.5, 48]} />
        <meshBasicMaterial color="#5b6cff" transparent opacity={0.55} />
      </mesh>
      {label && <Label position={exhibit.plate.position} size={[exhibit.plate.width, 1]} label={label} doubleSided />}
      <ClickTarget position={exhibit.plate.position} onActivate={open}>
        <boxGeometry args={[exhibit.plate.width, 1, 0.3]} />
      </ClickTarget>
    </>
  )
}

/** A rope barrier. Solid, so exhibits cannot be walked through. */
function Fence({ placement }: { placement: Placement }) {
  const { object, center, size } = usePlacedModel(placement)

  return (
    <>
      <primitive object={object} />
      <RigidBody type="fixed" colliders={false} position={[center.x, center.y, center.z]}>
        <CuboidCollider args={[size.x / 2, size.y / 2, size.z / 2]} />
      </RigidBody>
    </>
  )
}

/** The round platform: floor, an invisible wall at its rim, and a glowing edge. */
function Platform() {
  const wall = useMemo(() => {
    const geometry = new CylinderGeometry(HALL_RADIUS - 0.5, HALL_RADIUS - 0.5, 40, 48, 1, true)
    geometry.translate(0, 20, 0)
    const vertices = new Float32Array(geometry.getAttribute('position').array)
    const indices = new Uint32Array(geometry.getIndex()?.array ?? [])
    geometry.dispose()
    return { vertices, indices }
  }, [])

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[HALL_RADIUS + 2, 1, HALL_RADIUS + 2]} position={[0, -1, 0]} />
        <TrimeshCollider args={[wall.vertices, wall.indices]} />
      </RigidBody>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[HALL_RADIUS, HALL_RADIUS, 0.5, 96]} />
        <meshStandardMaterial color="#262a3f" roughness={0.8} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[HALL_RADIUS - 0.6, HALL_RADIUS, 96]} />
        <meshBasicMaterial color="#7c8cff" />
      </mesh>
    </>
  )
}

/** The way back to the town: a lit doorway on the rim, with a red carpet leading up to it. */
function Doorway() {
  const activate = useMuseumStore((state) => state.activate)
  const [x, , z] = HALL_DOOR

  return (
    <>
      <mesh position={[x - 2.6, 4, z]}>
        <boxGeometry args={[0.5, 8, 0.5]} />
        <meshStandardMaterial color="#3b4062" roughness={0.6} />
      </mesh>
      <mesh position={[x + 2.6, 4, z]}>
        <boxGeometry args={[0.5, 8, 0.5]} />
        <meshStandardMaterial color="#3b4062" roughness={0.6} />
      </mesh>
      <mesh position={[x, 8.25, z]}>
        <boxGeometry args={[5.7, 0.5, 0.5]} />
        <meshStandardMaterial color="#3b4062" roughness={0.6} />
      </mesh>
      {/* the opening itself: warm light from the town */}
      <mesh position={[x, 4, z + 0.1]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[4.7, 8]} />
        <meshBasicMaterial color="#f6c56b" transparent opacity={0.85} />
      </mesh>
      <Label position={[x, 4.6, z - 0.05]} rotationY={Math.PI} size={[4, 1]} label={DOOR_LABEL} transparent />
      <ClickTarget position={[x, 4, z - 0.2]} onActivate={() => activate('exit')}>
        <boxGeometry args={[5.2, 8, 0.6]} />
      </ClickTarget>
      <StaticModel placement={EXIT_SIGN} />
      <mesh position={[x, 0.03, z - 7]}>
        <boxGeometry args={[4, 0.04, 14]} />
        <meshStandardMaterial color="#8f1d2c" roughness={0.9} />
      </mesh>
    </>
  )
}

/** First floor of the museum: six space telescopes floating over a platform in space. */
export function MuseumHallScene({ fromLift }: { fromLift: boolean }) {
  return (
    <SceneCanvas label="박물관 1층. 별 아래 원형 전시장에 우주 망원경 여섯 기가 떠 있습니다." camera={{ fov: 60, near: 0.1, far: 1200, position: [0, 6, 48] }}>
      <color attach="background" args={['#04050d']} />
      <Stars radius={180} depth={60} count={7000} factor={11} saturation={0} fade speed={0.4} />
      <ambientLight intensity={1.1} />
      <hemisphereLight args={['#c7d2ff', '#1a1c2c', 0.9]} />
      <directionalLight position={[-20, 40, 30]} intensity={2.4} />
      <Suspense fallback={null}>
        <Physics timeStep="vary">
          <Platform />
          <Doorway />
          {EXHIBITS.map((exhibit) => (
            <TelescopeExhibit key={exhibit.id} exhibit={exhibit} />
          ))}
          {FENCES.map((fence) => (
            <Fence key={fence.position.join(',')} placement={fence} />
          ))}
          <Elevator placement={HALL_ELEVATOR} />
          <Player
            spawn={fromLift ? HALL_LIFT_SPAWN : HALL_SPAWN}
            yaw={fromLift ? HALL_LIFT_YAW : 0}
            scale={MUSEUM_PLAYER_SCALE}
            tracker={position}
            isPaused={museumPaused}
          />
          <SceneReady />
        </Physics>
        <ProximityWatcher points={POINTS} tracker={position} onChange={setNear} />
      </Suspense>
    </SceneCanvas>
  )
}

for (const url of MUSEUM_MODEL_URLS) useGLTF.preload(url)
