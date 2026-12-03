import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import type { HatId } from '@/lib/hat'
import { Part } from './Part'
import { BLUSH_MATERIAL, BODY, BODY_SHADE, GOLD, GOLD_SHADE, SHAPES, toonMaterial } from './parts'

function StarBand() {
  const star = useRef<Group>(null)
  const gold = useMemo(() => toonMaterial(GOLD, GOLD_SHADE), [])

  useFrame((_, delta) => {
    if (star.current) star.current.rotation.y += delta * 1.6
  })

  return (
    <group position={[0, 1.18, 0]}>
      <Part shape={SHAPES.stalk} material={gold} position={[0, 0.28, 0]} />
      <Part ref={star} shape={SHAPES.star} material={gold} position={[0, 0.95, 0]} />
    </group>
  )
}

/** What the mascot wears on its head. Placed from the middle of the head. */
export function Hat({ id }: { id: HatId }) {
  const gold = useMemo(() => toonMaterial(GOLD, GOLD_SHADE), [])
  const purple = useMemo(() => toonMaterial('#7b4fc4', '#4b2c8c'), [])
  const white = useMemo(() => toonMaterial(BODY, BODY_SHADE), [])

  if (id === 'witch') {
    return (
      <group position={[0, 0.88, 0]} rotation={[-0.1, 0, 0.12]}>
        <Part shape={SHAPES.witchHat} material={purple} />
        <Part shape={SHAPES.hatBand} material={gold} position={[0, 0.3, 0]} />
      </group>
    )
  }
  if (id === 'bunny') {
    return (
      <>
        {[1, -1].map((side) => (
          <group key={side} position={[side * 0.46, 0.92, 0]} rotation={[-0.08, 0, side * -0.2]}>
            <Part shape={SHAPES.ear} material={white} position={[0, 0.82, 0]} />
            <mesh geometry={SHAPES.earInside} material={BLUSH_MATERIAL} position={[0, 0.8, 0.15]} />
          </group>
        ))}
      </>
    )
  }
  if (id === 'star') return <StarBand />
  // The crown sits askew, as it does in the logo.
  return <Part shape={SHAPES.crown} material={gold} position={[0.4, 1.04, 0.05]} rotation={[0, 0, -0.36]} />
}
