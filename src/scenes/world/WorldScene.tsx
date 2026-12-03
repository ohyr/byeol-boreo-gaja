import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { Suspense, useRef, useState } from 'react'
import type { Group } from 'three'
import { Player } from '@/scenes/shared/Player'
import { SceneCanvas } from '@/scenes/shared/SceneCanvas'
import { SceneReady } from '@/scenes/shared/SceneReady'
import { Shuttle } from '@/scenes/shared/Shuttle'
import { StaticModel } from '@/scenes/shared/StaticModel'
import { isPaused, useUiStore } from '@/store/ui'
import { Lights } from './Lights'
import { Museum } from './Museum'
import { Npc, NpcProximity } from './Npc'
import { Observatory } from './Observatory'
import { MoveReporter, Peers } from './Peers'
import { playerPosition, trackPlayerMotion } from './player-state'
import { Sky } from './Sky'
import { WitchHouse } from './WitchHouse'
import {
  GROUND,
  LIBRARY,
  ROAD_Y,
  NPCS,
  SATELLITE,
  SATELLITE_ORBIT_RADIUS,
  SATELLITE_SECONDS_PER_TURN,
  SHUTTLE,
  scatteredSpawn,
  WORLD_MODEL_URLS,
  type Placement,
} from './world-data'

/** The satellite inside the group that turns: out on the rim of its circle. */
const SATELLITE_ON_CIRCLE: Placement = { ...SATELLITE, position: [0, 0, SATELLITE_ORBIT_RADIUS] }

function Satellite() {
  const group = useRef<Group>(null)

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += (delta * Math.PI * 2) / SATELLITE_SECONDS_PER_TURN
  })

  return (
    <group ref={group} position={SATELLITE.position}>
      <StaticModel placement={SATELLITE_ON_CIRCLE} castShadow />
    </group>
  )
}

/** Catches the player just under the asphalt, in case the ground mesh has a gap somewhere. */
function SafetyFloor() {
  return (
    <RigidBody type="fixed" colliders={false} position={[0, ROAD_Y - 1.6, -80]}>
      <CuboidCollider args={[450, 1, 450]} />
    </RigidBody>
  )
}

const worldPaused = () => isPaused(useUiStore.getState())

/** The player in the town. Back from a building, they start where they left; otherwise somewhere around the crossing. */
function WorldPlayer() {
  const [spawn] = useState(() => useUiStore.getState().returnPoint ?? scatteredSpawn())
  return <Player spawn={spawn} tracker={playerPosition} isPaused={worldPaused} onMotion={trackPlayerMotion} />
}

/** The main town: five places to visit, each with an NPC out front. */
export function WorldScene() {
  return (
    <SceneCanvas label="별 보러 가자 월드. 도로를 사이에 두고 천문대, 도서관, 박물관, 우주선, 별자리 운세 집이 있습니다." shadows camera={{ fov: 60, near: 0.3, far: 4000, position: [0, 8, 18] }}>
      <color attach="background" args={['#0b1026']} />
      <Suspense fallback={null}>
        <Sky />
        <Lights />
        {/* One physics step per rendered frame: the only moving body is the kinematic player. */}
        <Physics timeStep="vary">
          <StaticModel placement={GROUND} solid receiveShadow />
          <SafetyFloor />
          <StaticModel placement={LIBRARY} solid castShadow receiveShadow />
          <Observatory />
          <Museum />
          <Shuttle spot={SHUTTLE} castShadow receiveShadow />
          <WitchHouse />
          <Satellite />
          {NPCS.map((npc) => (
            <Npc key={npc.id} npc={npc} />
          ))}
          <WorldPlayer />
          <SceneReady />
        </Physics>
        <NpcProximity />
        <Peers />
        <MoveReporter />
      </Suspense>
    </SceneCanvas>
  )
}

for (const url of WORLD_MODEL_URLS) useGLTF.preload(url)
