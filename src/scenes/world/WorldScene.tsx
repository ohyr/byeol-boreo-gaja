import { useGLTF } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { Suspense, useEffect, useRef } from 'react'
import type { Group } from 'three'
import { useUiStore } from '@/store/ui'
import { Lights } from './Lights'
import { Npc, NpcProximity } from './Npc'
import { Player } from './Player'
import { Sky } from './Sky'
import { StaticModel } from './StaticModel'
import {
  BUILDINGS,
  GROUND,
  ROAD_Y,
  modelUrl,
  NPCS,
  PLAYER,
  SATELLITE,
  SATELLITE_SECONDS_PER_TURN,
  WORLD_MODEL_FILES,
  type Placement,
} from './world-data'

const SATELLITE_AT_ORIGIN: Placement = { ...SATELLITE, position: [0, 0, 0] }

function Satellite() {
  const group = useRef<Group>(null)

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += (delta * Math.PI * 2) / SATELLITE_SECONDS_PER_TURN
  })

  return (
    <group ref={group} position={SATELLITE.position}>
      <StaticModel placement={SATELLITE_AT_ORIGIN} castShadow />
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

/** Mounts with the rest of the scene once Suspense lets go, which is the moment the loading screen can leave. */
function SceneReady() {
  useEffect(() => {
    useUiStore.getState().setSceneReady(true)
    return () => useUiStore.getState().resetWorld()
  }, [])
  return null
}

/** The main town: five places to visit, each with an NPC out front. */
export function WorldScene() {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ fov: 60, near: 0.3, far: 4000, position: [0, 8, 18] }}>
      <color attach="background" args={['#0b1026']} />
      <Suspense fallback={null}>
        <Sky />
        <Lights />
        {/* One physics step per rendered frame: the only moving body is the kinematic player. */}
        <Physics timeStep="vary" gravity={[0, PLAYER.gravity, 0]}>
          <StaticModel placement={GROUND} solid receiveShadow />
          <SafetyFloor />
          {BUILDINGS.map((building) => (
            <StaticModel key={building.file} placement={building} solid castShadow receiveShadow />
          ))}
          <Satellite />
          {NPCS.map((npc) => (
            <Npc key={npc.id} npc={npc} />
          ))}
          <Player />
          <SceneReady />
        </Physics>
        <NpcProximity />
      </Suspense>
    </Canvas>
  )
}

for (const file of WORLD_MODEL_FILES) useGLTF.preload(modelUrl(file))
