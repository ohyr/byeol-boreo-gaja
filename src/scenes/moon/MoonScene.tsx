import { Stars, useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Box3, Raycaster, Vector3, type Group, type Mesh } from 'three'
import { exposeDebug } from '@/lib/debug'
import type { Flag } from '@/lib/flags'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'
import { Player } from '@/scenes/shared/Player'
import type { ProximityPoint } from '@/scenes/shared/proximity'
import { ProximityWatcher } from '@/scenes/shared/ProximityWatcher'
import { SceneCanvas } from '@/scenes/shared/SceneCanvas'
import { SceneReady } from '@/scenes/shared/SceneReady'
import { StaticModel } from '@/scenes/shared/StaticModel'
import { usePlacedModel } from '@/scenes/shared/usePlacedModel'
import { moonPaused, useMoonStore, type MoonTarget } from '@/store/moon'
import { Earth } from './Earth'
import {
  FLAG_SCALE,
  FLAG_URL,
  flagSlot,
  MAX_FLAGS_SHOWN,
  MOON_GRAVITY,
  MOON_GROUND,
  MOON_MODEL_URLS,
  MOON_PLAYER_SCALE,
  MOON_SPAWN,
  PILOT,
  PILOT_SPOT,
  RABBIT,
  SHIP,
} from './layout'

/** The player's position on the moon. */
const position = new Vector3()
exposeDebug('moonPosition', position)

const setNear = (id: string | null) => useMoonStore.getState().setNear(id as MoonTarget | null)

/** Height of the terrain under any point, by casting a ray straight down at the ground model. */
function useTerrainHeight(): (x: number, z: number) => number {
  const { object } = usePlacedModel(MOON_GROUND)
  return useMemo(() => {
    const raycaster = new Raycaster()
    const from = new Vector3()
    const down = new Vector3(0, -1, 0)
    return (x: number, z: number) => {
      raycaster.set(from.set(x, 500, z), down)
      return raycaster.intersectObject(object, true)[0]?.point.y ?? RABBIT.position[1]
    }
  }, [object])
}

/** The moon rabbit: quizmaster and keeper of the flags. */
function Rabbit() {
  const group = useRef<Group>(null)
  const { scene, animations } = useGLTF(RABBIT.url)
  const { actions, names } = useAnimations(animations, group)
  const activate = useMoonStore((state) => state.activate)
  const [x, y, z] = RABBIT.position

  useEffect(() => {
    const clip = names[0]
    const action = clip ? actions[clip] : null
    action?.reset().play()
    return () => {
      action?.stop()
    }
  }, [actions, names])

  return (
    <>
      {/* Rigged, so the loaded model is used as it is: cloning it would need its skeleton rebuilt. */}
      <group ref={group} position={[x, y, z]}>
        <primitive object={scene} />
      </group>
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
  const [x, , z] = PILOT_SPOT

  return (
    <>
      <StaticModel placement={PILOT} />
      <RigidBody type="fixed" colliders={false} position={[x, 1, z]}>
        <CapsuleCollider args={[3.5, 2.6]} />
      </RigidBody>
      <ClickTarget position={[x, 1, z]} onActivate={() => activate('pilot')}>
        <cylinderGeometry args={[3.6, 3.6, 12, 12]} />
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

/**
 * The flag model is a pole about 490 units long with the cloth at the top, and its origin sits near
 * the cloth. The 2022 scene sank it into the ground until some 60 units stuck out; the same is done
 * here, measured from the terrain under each flag instead of from a fixed height.
 */
const FLAG_ORIGIN_BELOW_GROUND = 6

interface FlagShape {
  /** How far the flag reaches above its origin, once scaled. */
  rise: number
}

function useFlagShape(): FlagShape {
  const { scene } = useGLTF(FLAG_URL)
  return useMemo(() => {
    const probe = scene.clone(true)
    probe.scale.set(...FLAG_SCALE)
    probe.updateMatrixWorld(true)
    return { rise: new Box3().setFromObject(probe).max.y }
  }, [scene])
}

function PlantedFlag({ flag, index, ground, rise }: { flag: Flag; index: number; ground: number; rise: number }) {
  const { scene } = useGLTF(FLAG_URL)
  const activate = useMoonStore((state) => state.activate)
  const { x, z } = flagSlot(index)
  const top = ground - FLAG_ORIGIN_BELOW_GROUND + rise

  const object = useMemo(() => {
    const clone = scene.clone(true)
    clone.scale.set(...FLAG_SCALE)
    clone.position.set(x, ground - FLAG_ORIGIN_BELOW_GROUND, z)
    return clone
  }, [scene, x, z, ground])
  const tag = useMemo(() => nameTag(flag.nickname), [flag.nickname])

  return (
    <>
      <primitive object={object} />
      <Label position={[x + 4, top + 4, z]} size={[16, 4]} label={tag} transparent doubleSided />
      <ClickTarget position={[x + 3, (ground + top) / 2, z]} onActivate={() => activate(`flag:${flag.id}`)}>
        <boxGeometry args={[14, top - ground, 6]} />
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
  const heightAt = useTerrainHeight()
  const { rise } = useFlagShape()
  const shown = flags.slice(0, MAX_FLAGS_SHOWN)
  const newest = flagSlot(0)

  return (
    <>
      {shown.map((flag, index) => {
        const { x, z } = flagSlot(index)
        return <PlantedFlag key={flag.id} flag={flag} index={index} ground={heightAt(x, z)} rise={rise} />
      })}
      {shown.length > 0 && <NewestMarker top={heightAt(newest.x, newest.z) - FLAG_ORIGIN_BELOW_GROUND + rise} />}
    </>
  )
}

/** Tells the HUD what the player is standing next to; the flag spots change as flags are planted. */
function Nearby() {
  const flags = useMoonStore((state) => state.flags)
  const points = useMemo<ProximityPoint[]>(
    () => [
      { id: 'rabbit', x: RABBIT.position[0], z: RABBIT.position[2], radius: 20 },
      { id: 'pilot', x: PILOT_SPOT[0], z: PILOT_SPOT[2], radius: 16 },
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
          <StaticModel placement={MOON_GROUND} solid />
          {/* far below the lowest valley: anyone who gets under the terrain is put back at the start */}
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[1500, 1, 1500]} position={[0, -140, 0]} />
          </RigidBody>
          <Rabbit />
          <StaticModel placement={SHIP} solid />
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
