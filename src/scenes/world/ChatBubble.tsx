import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, Vector3, type Sprite, type SpriteMaterial } from 'three'
import { useRoomStore } from '@/realtime/store'
import { makeBubbleTexture } from '@/scenes/shared/label-texture'
import { bubbleDuration, bubbleLook } from './speech'

/** Scene units per canvas pixel: the same as the name tags, so the two read at the same size. */
const UNITS_PER_PIXEL = 1 / 75
/**
 * Distance from the camera at which a bubble has its plain size (about the player's own). Nearer it
 * shrinks and farther it grows, within limits, so it neither fills the screen nor becomes unreadable.
 */
const PLAIN_DISTANCE = 18
const SIZE_LIMITS = [0.5, 1.8] as const

const where = new Vector3()

interface ChatBubbleProps {
  /** Whose last line to show. */
  id: string
  /** Height of the tail's tip above the speaker's feet. */
  bottom: number
}

/**
 * The last thing somebody said, over their head for a few seconds. Lines said before the visitor
 * arrived stay in the chat panel only.
 */
export function ChatBubble({ id, bottom }: ChatBubbleProps) {
  const bubble = useRoomStore((state) => state.bubbles[id])
  const sprite = useRef<Sprite>(null)
  const material = useRef<SpriteMaterial>(null)
  const shown = useRef<{ key: string; at: number } | null>(null)

  const drawn = useMemo(() => (bubble ? { key: bubble.key, ...makeBubbleTexture(bubble.text), duration: bubbleDuration(bubble.text) } : null), [bubble])
  useEffect(() => () => drawn?.texture.dispose(), [drawn])

  useFrame(({ camera }) => {
    const node = sprite.current
    if (!node || !material.current || !drawn) return
    const now = performance.now() / 1000
    if (shown.current?.key !== drawn.key) shown.current = { key: drawn.key, at: now }
    const { opacity, scale } = bubbleLook(now - shown.current.at, drawn.duration)
    node.visible = opacity > 0
    if (!node.visible) return
    material.current.opacity = opacity
    const distance = camera.position.distanceTo(node.getWorldPosition(where))
    const size = scale * MathUtils.clamp(distance / PLAIN_DISTANCE, SIZE_LIMITS[0], SIZE_LIMITS[1]) * UNITS_PER_PIXEL
    node.scale.set(drawn.width * size, drawn.height * size, 1)
  })

  if (!drawn) return null

  // Anchored at the tip of the tail, so the bubble grows upward from over the speaker's head.
  return (
    <sprite ref={sprite} position={[0, bottom, 0]} center={[0.5, 0]} visible={false} renderOrder={1}>
      <spriteMaterial ref={material} map={drawn.texture} toneMapped={false} transparent depthWrite={false} opacity={0} />
    </sprite>
  )
}

/** The visitor's own bubble; it waits until the room has said who the visitor is. */
export function SelfBubble({ bottom }: { bottom: number }) {
  const selfId = useRoomStore((state) => state.selfId)
  return selfId ? <ChatBubble id={selfId} bottom={bottom} /> : null
}
