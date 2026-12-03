import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MathUtils, type Group, type Mesh } from 'three'
import { Part } from '@/scenes/avatar/Part'
import { BLUSH_MATERIAL, BODY, INK_MATERIAL, toonMaterial } from '@/scenes/avatar/parts'
import { eyeOpen } from '@/scenes/avatar/pose'
import { MOON_MILL, MOON_RABBIT, MORTAR_SPOT, NOSE_PINK, RABBIT, SHINE_MATERIAL } from './figure-parts'
import { pounding } from './pounding'

/** White fur in the cool light of the moon. */
const FUR = [BODY, '#a9b9e3'] as const
const PINK = ['#ffc2cf', '#f08aa3'] as const
const HEADBAND = ['#e0384f', '#9c1c30'] as const
const WOOD = ['#8a5a35', '#55341c'] as const
const HANDLE = ['#d1a46c', '#93673a'] as const
const DOUGH = ['#fffaf0', '#e3d6bf'] as const

/** The swing of the mallet from hanging straight down, and the lean of the body: down in the mortar, and raised. */
const SWING = { down: -1.35, up: -2.0 } as const
const LEAN = { down: 0.15, up: -0.12 } as const

const [HIP_X, HIP_Y, HIP_Z] = MOON_MILL.hips
const HEAD_Y = 3.15 - HIP_Y

/**
 * The moon rabbit, pounding rice cakes as the old tale has it: a white rabbit in a red headband,
 * both paws on a wooden mallet, bowing into every stroke. The mortar stands in front of it, and the
 * dough squashes when the mallet lands. Origin at the feet, facing +z; `phase` shifts its moves.
 */
export function MoonRabbit({ phase = 0 }: { phase?: number }) {
  const upper = useRef<Group>(null)
  const swing = useRef<Group>(null)
  const head = useRef<Group>(null)
  const ears = useRef<(Group | null)[]>([])
  const tails = useRef<(Group | null)[]>([])
  const dough = useRef<Group>(null)
  const leftEye = useRef<Mesh>(null)
  const rightEye = useRef<Mesh>(null)
  const time = useRef(phase)

  const look = useMemo(
    () => ({
      fur: toonMaterial(...FUR),
      pink: toonMaterial(...PINK),
      headband: toonMaterial(...HEADBAND),
      wood: toonMaterial(...WOOD),
      handle: toonMaterial(...HANDLE),
      dough: toonMaterial(...DOUGH),
    }),
    [],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    time.current += delta
    const t = time.current
    const { lift, impact } = pounding(t)
    const lean = MathUtils.lerp(LEAN.down, LEAN.up, lift)

    if (upper.current) upper.current.rotation.x = lean
    if (swing.current) swing.current.rotation.x = MathUtils.lerp(SWING.down, SWING.up, lift)
    // The head keeps looking ahead while the body turns and bows, and nods a little with every stroke.
    if (head.current) head.current.rotation.set(-lean * 0.6 + impact * 0.06, -MOON_MILL.turn + Math.sin(t * 0.4) * 0.08, Math.sin(t * 0.7) * 0.04)
    ears.current.forEach((ear, i) => {
      if (!ear) return
      const side = i === 0 ? 1 : -1
      ear.rotation.set(-0.12 - lift * 0.1 + impact * 0.22, 0, -side * (0.22 + Math.sin(t * 1.3 + i) * 0.04))
    })
    tails.current.forEach((tail, i) => {
      if (!tail) return
      tail.rotation.set(0.35 + Math.sin(t * 5 + i * 1.7) * 0.15 + impact * 0.25, 0, (i === 0 ? 0.25 : 0.6) + Math.sin(t * 3.1 + i) * 0.08)
    })
    if (dough.current) dough.current.scale.set(1 + impact * 0.18, 1 - impact * 0.35, 1 + impact * 0.18)
    if (leftEye.current && rightEye.current) {
      // A squint at every blow, from the effort.
      const open = Math.max(0.12, Math.min(eyeOpen(t), 1 - impact * 0.8))
      leftEye.current.scale.y = open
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

      {/* Turned first, then bowed: the bow is toward the mortar. */}
      <group ref={upper} position={[HIP_X, HIP_Y, HIP_Z]} rotation={[LEAN.down, MOON_MILL.turn, 0, 'YXZ']}>
        <Part shape={RABBIT.torso} material={look.fur} position={[0, 1.45 - HIP_Y, 0]} />

        {/* Both arms and the mallet swing together from the shoulders, both paws on the handle. */}
        <group ref={swing} position={MOON_MILL.shoulders}>
          {[1, -1].map((side) => (
            <group key={side} position={[side * MOON_MILL.shoulderX, 0, 0]} rotation={[0, 0, -side * MOON_MILL.armTurnIn]}>
              <Part shape={MOON_RABBIT.arm} material={look.fur} />
            </group>
          ))}
          <group position={[0, -MOON_MILL.grip, 0]}>
            <Part shape={MOON_RABBIT.handle} material={look.handle} />
            <Part shape={MOON_RABBIT.malletHead} material={look.wood} />
          </group>
        </group>

        <group ref={head} position={[0, HEAD_Y, 0]} rotation={[0, -MOON_MILL.turn, 0]}>
          <Part shape={RABBIT.head} material={look.fur} />
          <mesh ref={leftEye} geometry={RABBIT.eye} material={INK_MATERIAL} position={[0.34, 0.02, 0.955]} rotation={[0, 0.33, 0]}>
            <mesh geometry={RABBIT.shine} material={SHINE_MATERIAL} position={[-0.035, 0.08, 0.045]} />
          </mesh>
          <mesh ref={rightEye} geometry={RABBIT.eye} material={INK_MATERIAL} position={[-0.34, 0.02, 0.955]} rotation={[0, -0.33, 0]}>
            <mesh geometry={RABBIT.shine} material={SHINE_MATERIAL} position={[-0.035, 0.08, 0.045]} />
          </mesh>
          <mesh geometry={RABBIT.nose} material={NOSE_PINK} position={[0, -0.25, 0.965]} />
          {[1, -1].map((side) => (
            <group key={side}>
              <mesh geometry={RABBIT.mouthHalf} material={INK_MATERIAL} position={[side * 0.065, -0.36, 0.935]} rotation={[0.42, 0, 0]} />
              <mesh geometry={RABBIT.blush} material={BLUSH_MATERIAL} position={[side * 0.6, -0.1, 0.83]} rotation={[0, side * 0.6, 0]} />
              <mesh geometry={RABBIT.whisker} material={INK_MATERIAL} position={[side * 0.62, -0.3, 0.8]} rotation={[0, side * 0.45, side * 0.12]} />
              <mesh geometry={RABBIT.whisker} material={INK_MATERIAL} position={[side * 0.62, -0.4, 0.78]} rotation={[0, side * 0.45, side * -0.1]} />
            </group>
          ))}
          {[1, -1].map((side, i) => (
            <group
              key={side}
              ref={(ear) => {
                ears.current[i] = ear
              }}
              position={[side * 0.5, 0.78, -0.12]}
            >
              <Part shape={RABBIT.ear} material={look.fur} position={[0, 0.9, 0]} />
              <mesh geometry={RABBIT.earInside} material={look.pink} position={[0, 0.85, 0.12]} />
            </group>
          ))}

          {/* A red headband, knotted at the back with its two ends flying. */}
          <Part shape={MOON_RABBIT.headband} material={look.headband} position={[0, 0.42, 0]} rotation={[-0.06, 0, 0.05]} />
          <group position={[0.74, 0.44, -0.68]}>
            <Part shape={MOON_RABBIT.knot} material={look.headband} />
            {[0, 1].map((i) => (
              <group
                key={i}
                ref={(tail) => {
                  tails.current[i] = tail
                }}
              >
                <Part shape={MOON_RABBIT.tail} material={look.headband} />
              </group>
            ))}
          </group>
        </group>
      </group>

      <group position={MORTAR_SPOT}>
        <Part shape={MOON_RABBIT.mortar} material={look.wood} />
        <group ref={dough} position={[0, MOON_RABBIT.doughFloor, 0]}>
          <Part shape={MOON_RABBIT.dough} material={look.dough} />
        </group>
      </group>
    </group>
  )
}
