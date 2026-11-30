import { useCursor } from '@react-three/drei'
import { useState, type ReactNode } from 'react'
import type { Vec3 } from './placement'

/** A drag that ends on a target is a camera move, not a click. */
const CLICK_SLOP_PX = 6

interface ClickTargetProps {
  position: Vec3
  rotationY?: number
  onActivate: () => void
  /** The geometry of the invisible hit area. */
  children: ReactNode
}

/** Invisible, cheap shape that reacts to clicks, so detailed models never have to be raycast. */
export function ClickTarget({ position, rotationY = 0, onActivate, children }: ClickTargetProps) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  return (
    <mesh
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(event) => {
        event.stopPropagation()
        if (event.delta <= CLICK_SLOP_PX) onActivate()
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {children}
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}
