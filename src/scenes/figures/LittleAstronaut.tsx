import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group, Mesh } from 'three'
import { Part } from '@/scenes/avatar/Part'
import { BLUSH_MATERIAL, BODY, GOLD, GOLD_SHADE, INK_MATERIAL, LINE_MATERIAL, toonMaterial } from '@/scenes/avatar/parts'
import { eyeOpen } from '@/scenes/avatar/pose'
import { ASTRONAUT, GLASS, GLINT_MATERIAL, HELMET, HELMET_INSIDE, MOUTH_MATERIAL, SHINE_MATERIAL, TONGUE_MATERIAL } from './figure-parts'

/** A white suit, shaded a cool blue-grey, with orange trim: the colours of the shuttle's pilot. */
const SUIT = [BODY, '#a9b6d8'] as const
const TRIM = ['#ff8f3f', '#d4561c'] as const
const PANEL = ['#dfe5f2', '#9aa6c4'] as const
const FUR = ['#d99a5b', '#a8652f'] as const
const MUZZLE = ['#fff0d9', '#e2bf96'] as const
const EAR_INSIDE = ['#f4a69c', '#d9786d'] as const
const RED = ['#ff5d6c', '#c9303f'] as const
const BLUE = ['#5cb8ff', '#2a7fd0'] as const

/** It hops twice and then stands a moment: the length of that cycle, and of the hopping in it. */
const HOP_EVERY = 3.6
const HOPS_LAST = 1
const HOP_HEIGHT = 0.32

/**
 * 이빙빙, who flies the shuttle: a bear cub in a white space suit and a glass bubble of a helmet,
 * bouncing on its toes and waving, all smiles, as if it cannot wait to take off. Origin at the feet,
 * facing +z; `phase` shifts its moves.
 */
export function LittleAstronaut({ phase = 0 }: { phase?: number }) {
  const body = useRef<Group>(null)
  const head = useRef<Group>(null)
  const waveArm = useRef<Group>(null)
  const otherArm = useRef<Group>(null)
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const antenna = useRef<Group>(null)
  const leftEye = useRef<Mesh>(null)
  const rightEye = useRef<Mesh>(null)
  const time = useRef(phase)

  const look = useMemo(
    () => ({
      suit: toonMaterial(...SUIT),
      trim: toonMaterial(...TRIM),
      panel: toonMaterial(...PANEL),
      fur: toonMaterial(...FUR),
      muzzle: toonMaterial(...MUZZLE),
      earInside: toonMaterial(...EAR_INSIDE),
      red: toonMaterial(...RED),
      blue: toonMaterial(...BLUE),
      gold: toonMaterial(GOLD, GOLD_SHADE),
    }),
    [],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    time.current += delta
    const t = time.current
    const cycle = t % HOP_EVERY
    // Two hops, each a half turn of a sine, then a rest with only a little bob.
    const hop = cycle < HOPS_LAST ? Math.abs(Math.sin((cycle / HOPS_LAST) * Math.PI * 2)) : 0

    if (body.current) body.current.position.y = hop * HOP_HEIGHT + Math.sin(t * 3) * 0.02
    if (leftLeg.current && rightLeg.current) {
      leftLeg.current.rotation.x = hop * 0.35
      rightLeg.current.rotation.x = -hop * 0.25
    }
    // One arm waves hello over the helmet; the other flaps up with every hop.
    if (waveArm.current) waveArm.current.rotation.set(-0.15, 0, -2.45 + Math.sin(t * 9) * 0.32)
    if (otherArm.current) otherArm.current.rotation.set(0, 0, 0.5 + hop * 1.1 + Math.sin(t * 2) * 0.04)
    if (head.current) head.current.rotation.set(0, Math.sin(t * 0.8) * 0.12, Math.sin(t * 1.5) * 0.1)
    if (antenna.current) antenna.current.rotation.z = -0.25 + Math.sin(t * 6) * 0.1 + hop * 0.15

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
        <group ref={leftLeg} position={[0.42, 0.8, 0]}>
          <Part shape={ASTRONAUT.leg} material={look.suit} />
          <Part shape={ASTRONAUT.boot} material={look.trim} position={[0, -0.64, 0.1]} />
        </group>
        <group ref={rightLeg} position={[-0.42, 0.8, 0]}>
          <Part shape={ASTRONAUT.leg} material={look.suit} />
          <Part shape={ASTRONAUT.boot} material={look.trim} position={[0, -0.64, 0.1]} />
        </group>

        <Part shape={ASTRONAUT.torso} material={look.suit} position={[0, 1.42, 0]} />
        <group position={[0, 1.72, 0.8]} rotation={[-0.35, 0, 0]}>
          <Part shape={ASTRONAUT.panel} material={look.panel} />
          <mesh geometry={ASTRONAUT.button} material={look.red} position={[-0.17, 0, 0.065]} />
          <mesh geometry={ASTRONAUT.button} material={look.gold} position={[0, 0, 0.065]} />
          <mesh geometry={ASTRONAUT.button} material={look.blue} position={[0.17, 0, 0.065]} />
        </group>
        <group position={[0, 1.75, -0.92]}>
          <Part shape={ASTRONAUT.backpack} material={look.suit} />
          <Part shape={ASTRONAUT.stripe} material={look.trim} position={[0, -0.15, 0]} />
        </group>

        <group ref={otherArm} position={[0.78, 2.0, 0.05]}>
          <Part shape={ASTRONAUT.arm} material={look.suit} />
          <Part shape={ASTRONAUT.glove} material={look.trim} position={[0, -0.86, 0]} />
        </group>
        <group ref={waveArm} position={[-0.78, 2.0, 0.05]}>
          <Part shape={ASTRONAUT.arm} material={look.suit} />
          <Part shape={ASTRONAUT.glove} material={look.trim} position={[0, -0.86, 0]} />
        </group>

        <Part shape={ASTRONAUT.collar} material={look.trim} position={[0, 2.25, 0]} />

        {/* The helmet: a bubble of glass with deep blue behind the face, and a glint on the front. */}
        <group position={[0, HELMET.y, 0]}>
          <mesh geometry={ASTRONAUT.bubble.fill} material={HELMET_INSIDE} />
          <mesh geometry={ASTRONAUT.bubble.hull} material={LINE_MATERIAL} />
          <mesh geometry={ASTRONAUT.glass} material={GLASS} renderOrder={1} />
          <mesh geometry={ASTRONAUT.glint} material={GLINT_MATERIAL} />
          <mesh geometry={ASTRONAUT.glintDot} material={GLINT_MATERIAL} />
          <group ref={antenna} position={[0.35, HELMET.radius - 0.05, -0.1]} rotation={[0, 0, -0.25]}>
            <Part shape={ASTRONAUT.antenna} material={look.panel} />
            <Part shape={ASTRONAUT.antennaBall} material={look.red} position={[0, 0.72, 0]} />
          </group>

          <group ref={head} position={[0, -0.05, 0.12]}>
            <Part shape={ASTRONAUT.head} material={look.fur} />
            {[1, -1].map((side) => (
              <group key={side} position={[side * 0.62, 0.66, -0.05]} rotation={[0, 0, side * -0.35]}>
                <Part shape={ASTRONAUT.ear} material={look.fur} />
                <mesh geometry={ASTRONAUT.earInside} material={look.earInside} position={[0, 0, 0.13]} />
              </group>
            ))}
            <Part shape={ASTRONAUT.muzzle} material={look.muzzle} position={[0, -0.27, 0.78]} />
            <mesh geometry={ASTRONAUT.nose} material={INK_MATERIAL} position={[0, -0.16, 0.99]} />
            <group position={[0, -0.36, 1.012]} rotation={[0.3, 0, 0]}>
              <mesh geometry={ASTRONAUT.mouth} material={MOUTH_MATERIAL} />
              <mesh geometry={ASTRONAUT.tongue} material={TONGUE_MATERIAL} position={[0, -0.055, 0.002]} />
            </group>
            <mesh ref={leftEye} geometry={ASTRONAUT.eye} material={INK_MATERIAL} position={[0.36, 0.1, 0.815]} rotation={[0, 0.38, 0]}>
              <mesh geometry={ASTRONAUT.shine} material={SHINE_MATERIAL} position={[-0.035, 0.07, 0.045]} />
              <mesh geometry={ASTRONAUT.shineSmall} material={SHINE_MATERIAL} position={[0.04, -0.07, 0.045]} />
            </mesh>
            <mesh ref={rightEye} geometry={ASTRONAUT.eye} material={INK_MATERIAL} position={[-0.36, 0.1, 0.815]} rotation={[0, -0.38, 0]}>
              <mesh geometry={ASTRONAUT.shine} material={SHINE_MATERIAL} position={[-0.035, 0.07, 0.045]} />
              <mesh geometry={ASTRONAUT.shineSmall} material={SHINE_MATERIAL} position={[0.04, -0.07, 0.045]} />
            </mesh>
            {[1, -1].map((side) => (
              <mesh key={side} geometry={ASTRONAUT.blush} material={BLUSH_MATERIAL} position={[side * 0.58, -0.12, 0.7]} rotation={[0, side * 0.65, 0]} />
            ))}
          </group>
        </group>
      </group>
    </group>
  )
}
