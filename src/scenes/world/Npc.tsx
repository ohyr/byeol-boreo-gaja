import { useCursor, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { useUiStore } from '@/store/ui'
import { playerPosition } from './player-state'
import { StaticModel } from '@/scenes/shared/StaticModel'
import { legacyRotation } from '@/scenes/shared/transforms'
import {
  EXCLAMATION_MARK_URL,
  EXCLAMATION_MARK_SCALE,
  PAVEMENT_Y,
  nearestNpc,
  type NpcDef,
  type Vec3,
} from './world-data'

/** A drag that ends on an NPC is a camera move, not a click. */
const CLICK_SLOP_PX = 6
const BODY_HEIGHT = 8
const BODY_RADIUS = 2.4

function ExclamationMark({ position, rotationDeg }: { position: Vec3; rotationDeg: Vec3 }) {
  const { scene } = useGLTF(EXCLAMATION_MARK_URL)
  const object = useMemo(() => scene.clone(true), [scene])
  const rotation = useMemo(() => legacyRotation(rotationDeg), [rotationDeg])
  const group = useRef<Group>(null)
  const time = useRef(0)

  useFrame((_, delta) => {
    time.current += delta
    // Offset by x so the five marks do not bob in unison.
    if (group.current) group.current.position.y = position[1] + Math.sin(time.current * 2.2 + position[0]) * 0.25
  })

  return (
    <group ref={group} position={position}>
      <primitive object={object} rotation={rotation} scale={EXCLAMATION_MARK_SCALE} />
    </group>
  )
}

/** An NPC standing in front of its building. Click it (or walk up and press E) to hear about the place. */
export function Npc({ npc }: { npc: NpcDef }) {
  const openDialog = useUiStore((state) => state.openDialog)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  const [x, , z] = npc.mark.position
  const center: Vec3 = [x, PAVEMENT_Y + BODY_HEIGHT / 2, z]

  return (
    <group>
      <StaticModel placement={npc.model} castShadow />
      <RigidBody type="fixed" colliders={false} position={center}>
        <CapsuleCollider args={[BODY_HEIGHT / 2 - 1.6, 1.6]} />
      </RigidBody>
      {/* Invisible, cheap hit target: raycasting the 70k-triangle model on every pointer move is wasteful. */}
      <mesh
        position={center}
        onClick={(event) => {
          event.stopPropagation()
          if (event.delta <= CLICK_SLOP_PX) openDialog(npc.id)
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <cylinderGeometry args={[BODY_RADIUS, BODY_RADIUS, BODY_HEIGHT, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <ExclamationMark position={npc.mark.position} rotationDeg={npc.mark.rotationDeg} />
    </group>
  )
}

/** Publishes which NPC, if any, the player is standing next to. Checked ten times a second. */
export function NpcProximity() {
  const elapsed = useRef(0)

  useFrame((_, delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.1) return
    elapsed.current = 0
    useUiStore.getState().setNearNpc(nearestNpc(playerPosition.x, playerPosition.z))
  })

  return null
}
