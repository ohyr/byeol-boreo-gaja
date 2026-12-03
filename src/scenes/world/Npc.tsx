import { useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { useRef, useState } from 'react'
import { LatheGeometry, SphereGeometry, Vector2, type Group } from 'three'
import { useUiStore } from '@/store/ui'
import { Figure } from '@/scenes/figures/Figure'
import { Character } from '@/scenes/shared/Character'
import { playerPosition } from './player-state'
import { wearablesOf } from './wearables'
import { nearestNpc, type NpcDef, type Vec3 } from './world-data'

/** A drag that ends on an NPC is a camera move, not a click. */
const CLICK_SLOP_PX = 6

/** The stroke of the "!": a bar with a rounded top that narrows toward the dot. About 1 tall. */
const MARK_BAR = new LatheGeometry(
  (
    [
      [0, -0.24],
      [0.1, -0.24],
      [0.13, -0.2],
      [0.24, 0.58],
      [0.22, 0.7],
      [0.14, 0.76],
      [0, 0.78],
    ] as const
  ).map(([radius, y]) => new Vector2(radius, y)),
  20,
)
const MARK_DOT = new SphereGeometry(0.2, 20, 14)
const MARK_COLOR = '#c81e1e'

/** A red "!" bobbing over an NPC's head, the same size as the 2022 one. */
function ExclamationMark({ position }: { position: Vec3 }) {
  const group = useRef<Group>(null)
  const time = useRef(0)

  useFrame((_, delta) => {
    time.current += delta
    // Offset by x so the five marks do not bob in unison.
    if (group.current) group.current.position.y = position[1] + Math.sin(time.current * 2.2 + position[0]) * 0.25
  })

  return (
    <group ref={group} position={position}>
      <mesh geometry={MARK_BAR}>
        <meshStandardMaterial color={MARK_COLOR} roughness={0.3} />
      </mesh>
      <mesh geometry={MARK_DOT} position={[0, -0.58, 0]}>
        <meshStandardMaterial color={MARK_COLOR} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** An NPC standing in front of its building. Click it (or walk up and press E) to hear about the place. */
export function Npc({ npc }: { npc: NpcDef }) {
  const openDialog = useUiStore((state) => state.openDialog)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  const [x, ground, z] = npc.model.position
  const center: Vec3 = [x, ground + npc.height / 2, z]

  return (
    <group>
      {'figure' in npc.model ? <Figure spot={npc.model} /> : <Character spot={npc.model} castShadow wears={wearablesOf(npc)} />}
      <RigidBody type="fixed" colliders={false} position={center}>
        <CapsuleCollider args={[Math.max(0.1, npc.height / 2 - npc.radius), npc.radius]} />
      </RigidBody>
      {/* Invisible hit target, a little roomier than the body: a moving figure is a poor thing to aim at. */}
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
        <cylinderGeometry args={[npc.radius * 1.2, npc.radius * 1.2, npc.height, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <ExclamationMark position={npc.mark.position} />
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
