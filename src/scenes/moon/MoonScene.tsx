import { Stars, useAnimations, useGLTF, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, CuboidCollider, CylinderCollider, Physics, RigidBody } from '@react-three/rapier'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Vector3, type Group, type Mesh, type Object3D } from 'three'
import { exposeDebug } from '@/lib/debug'
import type { Flag } from '@/lib/flags'
import { Character } from '@/scenes/shared/Character'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'
import { PILOT_SIZE } from '@/scenes/shared/pilot'
import { Player } from '@/scenes/shared/Player'
import type { ProximityPoint } from '@/scenes/shared/proximity'
import { ProximityWatcher } from '@/scenes/shared/ProximityWatcher'
import { SceneCanvas } from '@/scenes/shared/SceneCanvas'
import { SceneReady } from '@/scenes/shared/SceneReady'
import { Shuttle } from '@/scenes/shared/Shuttle'
import { moonPaused, useMoonStore, type MoonTarget } from '@/store/moon'
import { Earth } from './Earth'
import { FlagPole } from './FlagPole'
import {
  DUST_TEXTURES,
  FLAG_CLOTH_IMAGE,
  FLAG_HEIGHT,
  flagSlot,
  MAX_FLAGS_SHOWN,
  MOON_GRAVITY,
  MOON_MODEL_URLS,
  MOON_PLAYER_SCALE,
  MOON_SPAWN,
  PILOT,
  RABBIT,
  SHIP,
} from './layout'
import { MoonGround } from './MoonGround'
import { MoonRocks } from './MoonRocks'
import { MORTAR_HEIGHT, MORTAR_RADIUS, MORTAR_SPOT, mortar, PESTLE_AIM, PESTLE_PAW, pestle, POUNDING_PACE } from './rice-cake-mill'
import { groundAt } from './terrain'

/** The player's position on the moon. */
const position = new Vector3()
exposeDebug('moonPosition', position)

const setNear = (id: string | null) => useMoonStore.getState().setNear(id as MoonTarget | null)

const paw = new Vector3()
const aim = new Vector3(...PESTLE_AIM)

/** The moon rabbit: quizmaster and keeper of the flags, pounding rice cakes while it waits. */
function Rabbit() {
  const group = useRef<Group>(null)
  const { scene, animations } = useGLTF(RABBIT.url)
  const { actions, names } = useAnimations(animations, group)
  const activate = useMoonStore((state) => state.activate)
  const [x, y, z] = RABBIT.position
  const mill = useMemo(() => ({ mortar: mortar(), pestle: pestle() }), [])
  const holder = useMemo<Object3D | undefined>(() => scene.getObjectByName(PESTLE_PAW), [scene])

  useEffect(() => {
    const clip = names[0]
    const action = clip ? actions[clip] : null
    action?.reset().setEffectiveTimeScale(POUNDING_PACE).play()
    return () => {
      action?.stop()
    }
  }, [actions, names])

  // After the clip has moved the paw (useAnimations steps it first): the pestle hangs from the paw
  // and points into the mortar, so it rises and falls as the rabbit bobs.
  useFrame(() => {
    if (!holder || !group.current) return
    holder.updateWorldMatrix(true, false)
    group.current.worldToLocal(holder.getWorldPosition(paw))
    mill.pestle.position.copy(paw)
    mill.pestle.lookAt(group.current.localToWorld(paw.copy(aim)))
  })

  return (
    <>
      {/* Rigged, so the loaded model is used as it is: cloning it would need its skeleton rebuilt. */}
      <group ref={group} position={[x, y, z]}>
        <primitive object={scene} />
        <primitive object={mill.mortar} position={MORTAR_SPOT} />
        <primitive object={mill.pestle} />
      </group>
      <RigidBody type="fixed" colliders={false} position={[x + MORTAR_SPOT[0], y + MORTAR_HEIGHT / 2, z + MORTAR_SPOT[2]]}>
        <CylinderCollider args={[MORTAR_HEIGHT / 2, MORTAR_RADIUS]} />
      </RigidBody>
      <RigidBody type="fixed" colliders={false} position={[x, y + 9, z]}>
        <CapsuleCollider args={[5, 4.5]} />
      </RigidBody>
      <ClickTarget position={[x, y + 10.5, z]} onActivate={() => activate('rabbit')}>
        <cylinderGeometry args={[5.5, 5.5, 21, 12]} />
      </ClickTarget>
    </>
  )
}

/** The pilot who flew the player here, waiting by the ship to fly back. */
function Pilot() {
  const activate = useMoonStore((state) => state.activate)
  const [x, ground, z] = PILOT.position
  const height = PILOT_SIZE.height * PILOT.scale
  const radius = PILOT_SIZE.radius * PILOT.scale

  return (
    <>
      <Character spot={PILOT} />
      <RigidBody type="fixed" colliders={false} position={[x, ground + height / 2, z]}>
        <CapsuleCollider args={[height / 2 - radius, radius]} />
      </RigidBody>
      <ClickTarget position={[x, ground + height / 2, z]} onActivate={() => activate('pilot')}>
        <cylinderGeometry args={[radius * 1.2, radius * 1.2, height, 12]} />
      </ClickTarget>
    </>
  )
}

function nameTag(nickname: string): LabelOptions {
  return {
    width: 512,
    height: 128,
    background: 'rgba(15, 23, 42, 0.78)',
    lines: [{ text: nickname, size: 56, weight: 700, color: '#fde68a' }],
  }
}

/** One visitor's flag, standing on the terrain under its spot, with their name over it. */
function PlantedFlag({ flag, index, ground }: { flag: Flag; index: number; ground: number }) {
  const activate = useMoonStore((state) => state.activate)
  const { x, z } = flagSlot(index)
  const top = ground + FLAG_HEIGHT
  const tag = useMemo(() => nameTag(flag.nickname), [flag.nickname])

  return (
    <>
      <FlagPole position={[x, ground, z]} />
      <Label position={[x + 4, top + 4, z]} size={[16, 4]} label={tag} transparent doubleSided />
      <ClickTarget position={[x + 3.5, (ground + top) / 2, z]} onActivate={() => activate(`flag:${flag.id}`)}>
        <boxGeometry args={[15, top - ground, 6]} />
      </ClickTarget>
    </>
  )
}

/** A bobbing arrow over the newest flag, where the rabbit says to look. */
function NewestMarker({ top }: { top: number }) {
  const marker = useRef<Mesh>(null)
  const time = useRef(0)
  const { x, z } = flagSlot(0)
  const base = top + 13

  useFrame((_, delta) => {
    time.current += delta
    if (marker.current) marker.current.position.y = base + Math.sin(time.current * 3) * 1.5
  })

  return (
    <mesh ref={marker} position={[x + 4, base, z]} rotation={[Math.PI, 0, 0]}>
      <coneGeometry args={[3, 6, 4]} />
      <meshBasicMaterial color="#ef4444" />
    </mesh>
  )
}

function Flags() {
  const flags = useMoonStore((state) => state.flags)
  const shown = flags.slice(0, MAX_FLAGS_SHOWN)
  const newest = flagSlot(0)

  return (
    <>
      {shown.map((flag, index) => {
        const { x, z } = flagSlot(index)
        return <PlantedFlag key={flag.id} flag={flag} index={index} ground={groundAt(x, z)} />
      })}
      {shown.length > 0 && <NewestMarker top={groundAt(newest.x, newest.z) + FLAG_HEIGHT} />}
    </>
  )
}

/** Tells the HUD what the player is standing next to; the flag spots change as flags are planted. */
function Nearby() {
  const flags = useMoonStore((state) => state.flags)
  const points = useMemo<ProximityPoint[]>(
    () => [
      { id: 'rabbit', x: RABBIT.position[0], z: RABBIT.position[2], radius: 20 },
      { id: 'pilot', x: PILOT.position[0], z: PILOT.position[2], radius: 16 },
      ...flags.slice(0, MAX_FLAGS_SHOWN).map((flag, index) => ({ id: `flag:${flag.id}`, ...flagSlot(index), radius: 7 })),
    ],
    [flags],
  )

  return <ProximityWatcher points={points} tracker={position} onChange={setNear} />
}

/** The moon: grey hills, the Earth in the sky, a rabbit with a quiz and a field of flags. */
export function MoonScene() {
  return (
    <SceneCanvas label="달 표면. 달토끼와 깃발들이 있고 하늘에 지구가 떠 있습니다." camera={{ fov: 60, near: 0.3, far: 6000, position: [0, 14, 30] }}>
      <color attach="background" args={['#020308']} />
      <Stars radius={1600} depth={500} count={9000} factor={90} saturation={0} fade speed={0.3} />
      <ambientLight intensity={0.75} />
      {/* the Sun, low and to the left */}
      <directionalLight position={[-300, 260, 180]} intensity={2.8} color="#fff6e5" />
      <Earth position={[520, 330, -760]} radius={230} />
      <Suspense fallback={null}>
        <Physics timeStep="vary">
          <MoonGround />
          <MoonRocks />
          {/* far below the lowest valley: anyone who walks off the edge of the ground is put back at the start */}
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[1500, 1, 1500]} position={[0, -140, 0]} />
          </RigidBody>
          <Rabbit />
          <Shuttle spot={SHIP} />
          <Pilot />
          <Flags />
          <Player spawn={MOON_SPAWN} scale={MOON_PLAYER_SCALE} gravityScale={MOON_GRAVITY} tracker={position} isPaused={moonPaused} />
          <SceneReady />
        </Physics>
        <Nearby />
      </Suspense>
    </SceneCanvas>
  )
}

for (const url of MOON_MODEL_URLS) useGLTF.preload(url)
useTexture.preload(FLAG_CLOTH_IMAGE)
useTexture.preload([DUST_TEXTURES.color, DUST_TEXTURES.normal])
