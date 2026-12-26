import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { useShallow } from 'zustand/react/shallow'
import { scarfColor } from '@/lib/scarf'
import { peerMotion } from '@/realtime/peer-motion'
import { DEFAULT_POSITION, MOVE_INTERVAL_MS, type Pace } from '@/realtime/protocol'
import { reportMove } from '@/realtime/room'
import { useRoomStore } from '@/realtime/store'
import { Avatar, type AvatarMotion } from '@/scenes/avatar/Avatar'
import { angleDelta } from '@/scenes/shared/controls'
import { makeTagTexture } from '@/scenes/shared/label-texture'
import { NAME_TAG, PACE_STRIDE, PLAYER_FEET_OFFSET } from '@/scenes/shared/player-config'
import { ChatBubble } from './ChatBubble'
import { playerMotion, playerPosition } from './player-state'

/** How quickly an avatar closes the gap to where its owner last said they were, per second. */
const EASE = 10
/** A jump this large is a respawn or a late arrival, not a walk: go there at once. */
const SNAP_DISTANCE = 40
function NameTag({ name }: { name: string }) {
  const tag = useMemo(() => makeTagTexture(name), [name])
  useEffect(() => () => tag.texture.dispose(), [tag])

  // A sprite always faces the camera, and shrinks with distance like everything else.
  return (
    <sprite position={[0, NAME_TAG.height, 0]} scale={[(tag.width / tag.height) * NAME_TAG.size, NAME_TAG.size, 1]}>
      <spriteMaterial map={tag.texture} toneMapped={false} transparent depthWrite={false} />
    </sprite>
  )
}

/** Somebody else's avatar. Positions arrive ten times a second; in between, it glides. */
function Peer({ id }: { id: string }) {
  const peer = useRoomStore((state) => state.peers[id])
  const [start] = useState(() => peerMotion.get(id) ?? { p: DEFAULT_POSITION, r: 0, m: 0 as const })
  const body = useRef<Group>(null)
  const turn = useRef<Group>(null)
  const motion = useRef<AvatarMotion>({ speed: 0, grounded: true })

  useFrame((_, rawDelta) => {
    const target = peerMotion.get(id)
    const node = body.current
    if (!target || !node) return
    const [x, y, z] = target.p
    const gap = Math.hypot(x - node.position.x, z - node.position.z)
    const lift = Math.abs(y - node.position.y)

    if (gap > SNAP_DISTANCE || lift > SNAP_DISTANCE) {
      node.position.set(x, y, z)
    } else {
      const ease = 1 - Math.exp(-EASE * Math.min(rawDelta, 0.1))
      node.position.x += (x - node.position.x) * ease
      node.position.y += (y - node.position.y) * ease
      node.position.z += (z - node.position.z) * ease
      if (turn.current) turn.current.rotation.y += angleDelta(turn.current.rotation.y, target.r) * ease
    }

    // Keep the feet going until the avatar has caught up with a player who just stopped.
    motion.current.speed = target.m === 0 && gap < 0.4 ? 0 : PACE_STRIDE[target.m === 2 ? 2 : 1]
    motion.current.grounded = lift < 0.6
  })

  if (!peer) return null

  return (
    <group ref={body} position={start.p}>
      <group position={[0, -PLAYER_FEET_OFFSET, 0]}>
        <group ref={turn} rotation={[0, start.r, 0]}>
          <Avatar motion={motion} scarfColor={scarfColor(peer.scarf).hex} hat={peer.hat} />
        </group>
        <NameTag name={peer.nickname} />
        <ChatBubble id={id} bottom={NAME_TAG.height + NAME_TAG.size / 2 + 0.15} />
      </group>
    </group>
  )
}

/** Everyone else who is in the world right now. They can be seen but not bumped into. */
export function Peers() {
  const ids = useRoomStore(useShallow((state) => Object.keys(state.peers)))
  return ids.map((id) => <Peer key={id} id={id} />)
}

const MOVED = 0.05
const TURNED = 0.03

/** What the room was last told about the player. Nothing yet, to begin with. */
const NOTHING_TOLD = { at: 0, x: Number.NaN, y: 0, z: 0, r: 0, m: -1 }

/** Tells the room where the player is, if anything has changed. Returns what the room knows now. */
function report(told: typeof NOTHING_TOLD, pace: Pace): typeof NOTHING_TOLD {
  const { x, y, z } = playerPosition
  const { facing } = playerMotion
  const same =
    Math.abs(x - told.x) < MOVED &&
    Math.abs(y - told.y) < MOVED &&
    Math.abs(z - told.z) < MOVED &&
    Math.abs(angleDelta(told.r, facing)) < TURNED &&
    pace === told.m
  if (same) return told
  // Not connected: keep the old record, so the first frame back online reports afresh.
  if (!reportMove([x, y, z], facing, pace)) return told
  return { at: performance.now(), x, y, z, r: facing, m: pace }
}

/**
 * Tells the room where the player is: at most ten times a second, and only when something has
 * changed, so a player standing and looking around sends nothing at all.
 */
export function MoveReporter() {
  const told = useRef(NOTHING_TOLD)

  useFrame(() => {
    if (performance.now() - told.current.at >= MOVE_INTERVAL_MS) told.current = report(told.current, playerMotion.pace)
  })

  // A hidden page draws no frames, and the player stops with them. The room has to hear about it, or
  // somebody who changes tabs in the middle of a walk goes on walking on the spot for everyone else.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') told.current = report(told.current, 0)
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  return null
}
