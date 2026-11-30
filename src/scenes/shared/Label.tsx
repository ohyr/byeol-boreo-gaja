import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { makeLabelTexture, type LabelOptions } from './label-texture'
import type { Vec3 } from './placement'

interface LabelProps {
  position: Vec3
  /** Rotation about the vertical axis, in radians. */
  rotationY?: number
  /** Size of the plane in scene units. */
  size: readonly [width: number, height: number]
  /** What to draw. Pass a stable object (module constant or memo), since it keys the texture. */
  label: LabelOptions
  /** Readable from both sides (mirrored on the back) or only from the front. */
  doubleSided?: boolean
  transparent?: boolean
}

/** A flat sign with text on it. */
export function Label({ position, rotationY = 0, size, label, doubleSided = false, transparent = false }: LabelProps) {
  const texture = useMemo(() => makeLabelTexture(label), [label])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <mesh position={position} rotation={[0, rotationY, 0]}>
      <planeGeometry args={[size[0], size[1]]} />
      <meshBasicMaterial map={texture} toneMapped={false} transparent={transparent} side={doubleSided ? DoubleSide : undefined} />
    </mesh>
  )
}
