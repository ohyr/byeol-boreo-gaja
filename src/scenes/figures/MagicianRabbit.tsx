import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group, Mesh } from 'three'
import { Part } from '@/scenes/avatar/Part'
import { BLUSH_MATERIAL, BODY, GOLD, GOLD_SHADE, INK_MATERIAL, toonMaterial } from '@/scenes/avatar/parts'
import { eyeOpen } from '@/scenes/avatar/pose'
import { CAPE_STAR_SPOTS, liningMaterial, NOSE_PINK, RABBIT, SHINE_MATERIAL, WAND_STAR_HEIGHT } from './figure-parts'

/** White fur, shaded lavender rather than the mascot's green. */
const FUR = [BODY, '#b9b2dc'] as const
const PINK = ['#ffc2cf', '#f08aa3'] as const
const CAPE = ['#5b3ba8', '#37216f'] as const
const LINING = ['#d8364c', '#8f1a2e'] as const
const HAT = ['#3e3175', '#221a4a'] as const
const BOW = ['#e0384f', '#9c1c30'] as const
const WAND = ['#2a2540', '#141127'] as const

/** Every few seconds it winks instead of blinking: for this long, at this point of the cycle. */
const WINK_EVERY = 7.3
const WINK_FROM = 6.5
const WINK_LASTS = 0.55
/** Sparkles circling the tip of the wand. */
const SPARKLES = [0, 1, 2]

/**
 * 권토끼, who reads the stars: a white rabbit in a tall hat with a gold star on its band, a bow tie,
 * and a purple cape sprinkled with stars. It waves its wand in slow circles, one ear folded over,
 * and now and then gives a knowing wink. Origin at the feet, facing +z; `phase` shifts its moves.
 */
export function MagicianRabbit({ phase = 0 }: { phase?: number }) {
  const upper = useRef<Group>(null)
  const head = useRef<Group>(null)
  const straightEar = useRef<Group>(null)
  const foldedEar = useRef<Group>(null)
  const earTip = useRef<Group>(null)
  const wandArm = useRef<Group>(null)
  const freeArm = useRef<Group>(null)
  const wandStar = useRef<Group>(null)
  const sparkles = useRef<(Mesh | null)[]>([])
  const leftEye = useRef<Mesh>(null)
  const rightEye = useRef<Mesh>(null)
  const time = useRef(phase)

  const look = useMemo(
    () => ({
      fur: toonMaterial(...FUR),
      pink: toonMaterial(...PINK),
      cape: toonMaterial(...CAPE),
      lining: liningMaterial(...LINING),
      hat: toonMaterial(...HAT),
      bow: toonMaterial(...BOW),
      wand: toonMaterial(...WAND),
      gold: toonMaterial(GOLD, GOLD_SHADE),
    }),
    [],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    time.current += delta
    const t = time.current

    if (upper.current) {
      upper.current.position.y = Math.sin(t * 1.8) * 0.03
      upper.current.rotation.z = Math.sin(t * 0.9) * 0.025
    }
    // A slow, curious tilt of the head, as if reading something in the visitor's face.
    if (head.current) head.current.rotation.set(Math.sin(t * 0.5) * 0.04, Math.sin(t * 0.37) * 0.12, Math.sin(t * 0.7) * 0.07)
    if (straightEar.current) straightEar.current.rotation.z = -0.3 + Math.sin(t * 1.3) * 0.05
    if (foldedEar.current) foldedEar.current.rotation.z = 0.3 + Math.sin(t * 1.1 + 1) * 0.04
    if (earTip.current) earTip.current.rotation.x = 1.0 + Math.sin(t * 1.7) * 0.12

    // The wand draws small circles in the air; the other paw rests.
    if (wandArm.current) wandArm.current.rotation.set(-0.95 + Math.sin(t * 1.6) * 0.14, 0, -0.32 + Math.cos(t * 1.6) * 0.1)
    if (freeArm.current) freeArm.current.rotation.set(0.05, 0, 0.42 + Math.sin(t * 1.8) * 0.03)
    if (wandStar.current) wandStar.current.rotation.y += delta * 2.2
    sparkles.current.forEach((sparkle, i) => {
      if (!sparkle) return
      const angle = t * 1.4 + (i * Math.PI * 2) / SPARKLES.length
      sparkle.position.set(Math.cos(angle) * 0.36, WAND_STAR_HEIGHT + Math.sin(angle * 1.3) * 0.12, Math.sin(angle) * 0.36)
      sparkle.scale.setScalar(0.55 + 0.45 * Math.max(0, Math.sin(t * 4.2 + i * 2.1)))
    })

    if (leftEye.current && rightEye.current) {
      const open = Math.max(0.1, eyeOpen(t))
      const cycle = t % WINK_EVERY
      const winking = cycle > WINK_FROM && cycle < WINK_FROM + WINK_LASTS
      leftEye.current.scale.y = winking ? 0.12 : open
      rightEye.current.scale.y = open
    }
  })

  return (
    // The shapes and materials are shared by every copy, so they must outlive this one.
    <group dispose={null}>
      {[1, -1].map((side) => (
        <group key={side}>
          <Part shape={RABBIT.leg} material={look.fur} position={[side * 0.42, 0.82, 0]} />
          <Part shape={RABBIT.foot} material={look.fur} position={[side * 0.42, 0.17, 0.24]} />
        </group>
      ))}

      <group ref={upper}>
        <Part shape={RABBIT.torso} material={look.fur} position={[0, 1.45, 0]} />

        <mesh geometry={RABBIT.cape.cloth} material={look.cape} castShadow />
        <mesh geometry={RABBIT.cape.cloth} material={look.lining} />
        <mesh geometry={RABBIT.cape.edges} material={INK_MATERIAL} />
        {CAPE_STAR_SPOTS.map(({ position, turn, size }) => (
          <mesh key={turn} geometry={RABBIT.capeStar} material={look.gold} position={position} rotation={[0, turn, 0]} scale={size} />
        ))}

        {/* A bow tie under the chin */}
        <group position={[0, 2.33, 0.58]} rotation={[-0.35, 0, 0]}>
          {[1, -1].map((side) => (
            <Part key={side} shape={RABBIT.bowWing} material={look.bow} position={[side * 0.17, 0, 0]} rotation={[0, 0, side * 0.3]} />
          ))}
          <Part shape={RABBIT.bowKnot} material={look.bow} position={[0, 0, 0.05]} />
        </group>

        <group ref={freeArm} position={[0.76, 2.0, 0.05]}>
          <Part shape={RABBIT.arm} material={look.fur} />
        </group>
        {/* The wand is held in the fist, across the forearm, so it points up and ahead. */}
        <group ref={wandArm} position={[-0.76, 2.0, 0.05]}>
          <Part shape={RABBIT.arm} material={look.fur} />
          <group position={[0, -0.72, 0.02]} rotation={[1.55, 0, 0]}>
            <Part shape={RABBIT.wand} material={look.wand} />
            <mesh geometry={RABBIT.wandTip} material={look.fur} />
            <group ref={wandStar} position={[0, WAND_STAR_HEIGHT, 0]}>
              <Part shape={RABBIT.wandStar} material={look.gold} />
            </group>
            {SPARKLES.map((i) => (
              <mesh
                key={i}
                ref={(mesh) => {
                  sparkles.current[i] = mesh
                }}
                geometry={RABBIT.sparkle}
                material={look.gold}
              />
            ))}
          </group>
        </group>

        <group ref={head} position={[0, 3.15, 0]}>
          <Part shape={RABBIT.head} material={look.fur} />
          <mesh ref={leftEye} geometry={RABBIT.eye} material={INK_MATERIAL} position={[0.34, 0.02, 0.955]} rotation={[0, 0.33, 0]}>
            <mesh geometry={RABBIT.shine} material={SHINE_MATERIAL} position={[-0.035, 0.08, 0.045]} />
          </mesh>
          <mesh ref={rightEye} geometry={RABBIT.eye} material={INK_MATERIAL} position={[-0.34, 0.02, 0.955]} rotation={[0, -0.33, 0]}>
            <mesh geometry={RABBIT.shine} material={SHINE_MATERIAL} position={[-0.035, 0.08, 0.045]} />
          </mesh>
          <mesh geometry={RABBIT.nose} material={NOSE_PINK} position={[0, -0.25, 0.965]} />
          {[1, -1].map((side) => (
            <mesh key={side} geometry={RABBIT.mouthHalf} material={INK_MATERIAL} position={[side * 0.065, -0.36, 0.935]} rotation={[0.42, 0, 0]} />
          ))}
          {[1, -1].map((side) => (
            <group key={side}>
              <mesh geometry={RABBIT.blush} material={BLUSH_MATERIAL} position={[side * 0.6, -0.1, 0.83]} rotation={[0, side * 0.6, 0]} />
              <mesh geometry={RABBIT.whisker} material={INK_MATERIAL} position={[side * 0.62, -0.3, 0.8]} rotation={[0, side * 0.45, side * 0.12]} />
              <mesh geometry={RABBIT.whisker} material={INK_MATERIAL} position={[side * 0.62, -0.4, 0.78]} rotation={[0, side * 0.45, side * -0.1]} />
            </group>
          ))}

          {/* One ear stands up; the other is folded over halfway. */}
          <group ref={straightEar} position={[0.55, 0.78, -0.12]} rotation={[-0.1, 0, -0.3]}>
            <Part shape={RABBIT.ear} material={look.fur} position={[0, 0.9, 0]} />
            <mesh geometry={RABBIT.earInside} material={look.pink} position={[0, 0.85, 0.12]} />
          </group>
          <group ref={foldedEar} position={[-0.55, 0.78, -0.12]} rotation={[-0.1, 0, 0.3]}>
            <Part shape={RABBIT.earLower} material={look.fur} position={[0, 0.5, 0]} />
            <mesh geometry={RABBIT.earLowerInside} material={look.pink} position={[0, 0.5, 0.12]} />
            <group ref={earTip} position={[0, 0.92, 0]}>
              <Part shape={RABBIT.earUpper} material={look.fur} position={[0, 0.42, 0]} />
            </group>
          </group>

          {/* The top hat sits between the ears, tipped toward the folded one. */}
          <group position={[-0.05, 0.9, 0.06]} rotation={[-0.12, 0, 0.16]}>
            <Part shape={RABBIT.topHat} material={look.hat} />
            <Part shape={RABBIT.hatBand} material={look.gold} position={[0, 0.2, 0]} />
            <Part shape={RABBIT.badge} material={look.gold} position={[0, 0.22, 0.43]} />
          </group>
        </group>
      </group>
    </group>
  )
}
