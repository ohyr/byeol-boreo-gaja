import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type Group, type Mesh } from 'three'
import { Part } from '@/scenes/avatar/Part'
import { BLUSH_MATERIAL, BODY, GOLD, GOLD_SHADE, INK_MATERIAL, toonMaterial } from '@/scenes/avatar/parts'
import { eyeOpen } from '@/scenes/avatar/pose'
import { SHINE_MATERIAL } from './figure-parts'
import { QUOKKA, QUOKKA_HEAD_Y, SNOUT } from './villager-parts'

/** A quokka's grey-brown, lighter on the snout, the cheeks and the belly, darker on the paws. */
const FUR = ['#ad8f74', '#76604e'] as const
const PALE_FUR = ['#c8ab90', '#917560'] as const
const LIGHT_FUR = ['#eedcc6', '#c9ad8e'] as const
const DARK_FUR = ['#5e4636', '#3a2a20'] as const
const TEAL = ['#2fb3a6', '#1a7a72'] as const
const PETAL = ['#ff9fc2', '#e0648f'] as const
const POLE = [BODY, '#a9b6d8'] as const

/** The flag arm, raised up and out, and how far it waves to either side of that. */
const FLAG_ARM = { up: -2.55, forward: 0.2, wave: 0.18 } as const
const BEAT = 2.4

/** Now and then one ear gives a flick. In seconds. */
const FLICK_EVERY = 3.3
const FLICK_LASTS = 0.25

/**
 * 윤쿼카, who guides visitors round the satellite museum: a round brown quokka with the famous
 * quokka grin, a teal neckerchief, a staff badge and a flower by one ear. She holds a guide's flag
 * high and waves it in time with a little bounce, the way guides gather a group. Origin at the feet,
 * facing +z; `phase` shifts her moves.
 */
export function QuokkaGuide({ phase = 0 }: { phase?: number }) {
  const body = useRef<Group>(null)
  const flagArm = useRef<Group>(null)
  const pole = useRef<Group>(null)
  const pennant = useRef<Group>(null)
  const otherArm = useRef<Group>(null)
  const head = useRef<Group>(null)
  const tail = useRef<Group>(null)
  const ears = useRef<(Group | null)[]>([])
  const leftEye = useRef<Mesh>(null)
  const rightEye = useRef<Mesh>(null)
  const time = useRef(phase)

  const look = useMemo(
    () => ({
      fur: toonMaterial(...FUR),
      snout: toonMaterial(...PALE_FUR),
      light: toonMaterial(...LIGHT_FUR),
      dark: toonMaterial(...DARK_FUR),
      teal: toonMaterial(...TEAL),
      petal: toonMaterial(...PETAL),
      pole: toonMaterial(...POLE),
      gold: toonMaterial(GOLD, GOLD_SHADE),
    }),
    [],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    time.current += delta
    const t = time.current
    const beat = Math.sin(t * BEAT)
    const wave = beat * FLAG_ARM.wave

    if (body.current) body.current.position.y = Math.abs(Math.sin(t * BEAT)) * 0.07
    if (flagArm.current) flagArm.current.rotation.set(FLAG_ARM.forward, 0, FLAG_ARM.up + wave)
    // The pole stays nearly upright in the paw and only leans a little with the wave.
    if (pole.current) pole.current.rotation.z = -FLAG_ARM.up - wave * 0.7
    if (pennant.current) pennant.current.rotation.y = Math.sin(t * 6) * 0.35
    // The free paw is held up in front of the chest, the way quokkas and kangaroos hold theirs.
    if (otherArm.current) otherArm.current.rotation.set(-1.05 + Math.sin(t * BEAT + 1) * 0.08, 0, 0.3)
    if (head.current) head.current.rotation.set(0.04, Math.sin(t * 0.6) * 0.12, Math.sin(t * 1.2) * 0.08)
    // Swept to one side, so that it shows from the front too.
    if (tail.current) tail.current.rotation.set(-0.45, 0.55 + Math.sin(t * 3) * 0.2, 0)
    const cycle = ((t % FLICK_EVERY) + FLICK_EVERY) % FLICK_EVERY
    const flick = cycle < FLICK_LASTS ? Math.sin((cycle / FLICK_LASTS) * Math.PI) * 0.35 : 0
    ears.current.forEach((ear, i) => {
      if (!ear) return
      const side = i === 0 ? 1 : -1
      // The ears take turns.
      const flicking = Math.floor(t / FLICK_EVERY) % 2 === i ? flick : 0
      ear.rotation.set(-0.1 - flicking, 0, -side * (0.6 + flicking))
    })
    if (leftEye.current && rightEye.current) {
      const open = Math.max(0.1, eyeOpen(t))
      leftEye.current.scale.y = open
      rightEye.current.scale.y = open
    }
  })

  return (
    // The shapes and materials are shared by every copy, so they must outlive this one.
    <group dispose={null}>
      <group ref={body}>
        {[1, -1].map((side) => (
          <group key={side}>
            <Part shape={QUOKKA.leg} material={look.fur} position={[side * 0.42, 0.82, 0]} />
            <Part shape={QUOKKA.foot} material={look.dark} position={[side * 0.42, 0.16, 0.2]} />
          </group>
        ))}
        <group ref={tail} position={[0, 0.85, -0.7]}>
          <Part shape={QUOKKA.tail} material={look.fur} />
        </group>

        <Part shape={QUOKKA.torso} material={look.fur} position={[0, 1.45, 0]} />
        <Part shape={QUOKKA.belly} material={look.light} position={[0, 1.3, 0.66]} />
        <Part shape={QUOKKA.neckerchief} material={look.teal} position={[0, 2.36, 0]} />
        <Part shape={QUOKKA.flap} material={look.teal} position={[0, 2.34, 0.66]} rotation={[-0.6, 0, 0]} />
        <Part shape={QUOKKA.badge} material={look.gold} position={[0.45, 1.85, 0.76]} rotation={[-0.2, 0.45, 0]} />

        <group ref={otherArm} position={[0.82, 2.0, 0.05]}>
          <Part shape={QUOKKA.arm} material={look.fur} />
          <Part shape={QUOKKA.paw} material={look.dark} position={[0, -0.86, 0]} />
        </group>
        <group ref={flagArm} position={[-0.82, 2.0, 0.05]}>
          <Part shape={QUOKKA.arm} material={look.fur} />
          <group position={[0, -0.86, 0]}>
            <group ref={pole}>
              <Part shape={QUOKKA.pole} material={look.pole} />
              <Part shape={QUOKKA.poleTop} material={look.gold} position={[0, QUOKKA.poleLength + 0.05, 0]} />
              <group ref={pennant}>
                <Part shape={QUOKKA.pennant} material={look.teal} />
                <Part shape={QUOKKA.pennantStar} material={look.gold} position={[-0.33, 1.64, 0.03]} />
              </group>
            </group>
            <Part shape={QUOKKA.paw} material={look.dark} />
          </group>
        </group>

        <group ref={head} position={[0, QUOKKA_HEAD_Y, 0]}>
          <Part shape={QUOKKA.head} material={look.fur} />
          {[1, -1].map((side, i) => (
            <group
              key={side}
              ref={(ear) => {
                ears.current[i] = ear
              }}
              position={[side * 0.86, 0.45, -0.1]}
            >
              <Part shape={QUOKKA.ear} material={look.fur} />
              <mesh geometry={QUOKKA.earInside} material={look.dark} position={[0, 0, 0.09]} />
            </group>
          ))}
          {[1, -1].map((side) => (
            <Part key={side} shape={QUOKKA.cheek} material={look.fur} position={[side * 0.5, -0.38, 0.28]} />
          ))}
          <Part shape={QUOKKA.snout} material={look.snout} position={[0, SNOUT.y, SNOUT.z]} />
          <mesh geometry={QUOKKA.nose} material={INK_MATERIAL} position={[0, -0.15, 1.08]} />
          <mesh geometry={QUOKKA.philtrum} material={INK_MATERIAL} />
          <mesh geometry={QUOKKA.grin} material={INK_MATERIAL} />
          <mesh ref={leftEye} geometry={QUOKKA.eye} material={INK_MATERIAL} position={[0.42, 0.12, 0.9]} rotation={[0, 0.42, 0]}>
            <mesh geometry={QUOKKA.shine} material={SHINE_MATERIAL} position={[-0.03, 0.055, 0.05]} />
            <mesh geometry={QUOKKA.shineSmall} material={SHINE_MATERIAL} position={[0.035, -0.06, 0.05]} />
          </mesh>
          <mesh ref={rightEye} geometry={QUOKKA.eye} material={INK_MATERIAL} position={[-0.42, 0.12, 0.9]} rotation={[0, -0.42, 0]}>
            <mesh geometry={QUOKKA.shine} material={SHINE_MATERIAL} position={[-0.03, 0.055, 0.05]} />
            <mesh geometry={QUOKKA.shineSmall} material={SHINE_MATERIAL} position={[0.035, -0.06, 0.05]} />
          </mesh>
          {[1, -1].map((side) => (
            <mesh key={side} geometry={QUOKKA.blush} material={BLUSH_MATERIAL} position={[side * 0.66, -0.2, 0.8]} rotation={[0, side * 0.65, 0]} />
          ))}

          {/* A flower by her left ear, facing out from the head. */}
          <group position={[0.68, 0.46, 0.58]} rotation={[-0.63, 0.8, 0, 'YXZ']}>
            {[0, 1, 2, 3, 4].map((i) => {
              const angle = (i / 5) * Math.PI * 2
              return <Part key={i} shape={QUOKKA.petal} material={look.petal} position={[Math.sin(angle) * 0.1, Math.cos(angle) * 0.1, 0]} rotation={[0, 0, -angle]} />
            })}
            <Part shape={QUOKKA.flowerMiddle} material={look.gold} position={[0, 0, 0.03]} />
          </group>
        </group>
      </group>
    </group>
  )
}

