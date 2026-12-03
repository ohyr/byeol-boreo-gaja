import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type Group, type Mesh } from 'three'
import { Part } from '@/scenes/avatar/Part'
import { BLUSH_MATERIAL, BODY, GOLD, GOLD_SHADE, INK_MATERIAL, toonMaterial } from '@/scenes/avatar/parts'
import { eyeOpen } from '@/scenes/avatar/pose'
import { liningMaterial, MOUTH_MATERIAL, SHINE_MATERIAL } from './figure-parts'
import { BOOK, READER, READER_HEAD_Y, READER_HIPS } from './villager-parts'

const DRESS = ['#4255a8', '#28306b'] as const
const COLLAR = [BODY, '#b9c0da'] as const
const TIGHTS = ['#4a3b5c', '#2d2340'] as const
const SHOES = ['#d0453a', '#87231b'] as const
const SKIN = ['#f8d5b5', '#d89c79'] as const
const HAIR = ['#5f382a', '#2f1a14'] as const
const COVER = ['#a8402e', '#62201a'] as const
const PAGES = ['#fbf1d6', '#d9c49a'] as const
const PENCIL = ['#ffc93c', '#d98d1a'] as const
const ERASER = ['#ff9fb0', '#d8687e'] as const
const WOOD = ['#f3d2a2', '#c99a62'] as const
const SWEAT = ['#c9ecff', '#73b8e8'] as const

/** Every few seconds she hefts the book back up, and a drop of sweat runs down. In seconds. */
const HEFT_EVERY = 4.6
const HEFT_LASTS = 0.8
const SWEAT_LASTS = 2.2

/** Where the shoulders are, from the hips, and how far the arms reach forward and in to the book. */
const SHOULDER = { x: 0.7, y: 2.18 - READER_HIPS, z: 0.12 } as const
const ARM_TURN = { x: -0.88, z: 0.15 } as const

/**
 * 박배우, who keeps the library: a woman with long brown hair, a bun with a pencil through it and
 * a blue dress with a white collar, hugging a book far too big for her. She sways under its weight,
 * hefts it back up every few seconds with her eyes screwed shut, and a drop of sweat runs down her
 * temple: "(무거워.....)". Origin at the feet, facing +z; `phase` shifts her moves.
 */
export function Reader({ phase = 0 }: { phase?: number }) {
  const upper = useRef<Group>(null)
  const skirt = useRef<Group>(null)
  const load = useRef<Group>(null)
  const head = useRef<Group>(null)
  const mouth = useRef<Mesh>(null)
  const sweat = useRef<Group>(null)
  const leftEye = useRef<Mesh>(null)
  const rightEye = useRef<Mesh>(null)
  const time = useRef(phase)

  const look = useMemo(
    () => ({
      dress: toonMaterial(...DRESS),
      collar: toonMaterial(...COLLAR),
      tights: toonMaterial(...TIGHTS),
      shoes: toonMaterial(...SHOES),
      skin: toonMaterial(...SKIN),
      hair: toonMaterial(...HAIR),
      hairInside: liningMaterial(...HAIR),
      cover: toonMaterial(...COVER),
      pages: toonMaterial(...PAGES),
      gold: toonMaterial(GOLD, GOLD_SHADE),
      pencil: toonMaterial(...PENCIL),
      eraser: toonMaterial(...ERASER),
      wood: toonMaterial(...WOOD),
      sweat: toonMaterial(...SWEAT),
    }),
    [],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    time.current += delta
    const t = time.current
    const cycle = ((t % HEFT_EVERY) + HEFT_EVERY) % HEFT_EVERY
    const heft = cycle < HEFT_LASTS ? Math.sin((cycle / HEFT_LASTS) * Math.PI) : 0
    const sway = Math.sin(t * 1.8)

    // Leaning back against the weight, swaying from side to side, and hitching the book up.
    if (upper.current) upper.current.rotation.set(-0.1 - heft * 0.06, 0, sway * 0.05)
    if (skirt.current) skirt.current.rotation.z = sway * 0.02
    if (load.current) load.current.position.y = heft * 0.16
    if (head.current) head.current.rotation.set(0.04 + heft * 0.1, Math.sin(t * 0.7) * 0.1, 0.06 - sway * 0.06)
    if (mouth.current) mouth.current.scale.set(1 - heft * 0.3, 1 - heft * 0.5, 1)

    if (sweat.current) {
      const run = cycle / SWEAT_LASTS
      sweat.current.visible = run < 1
      if (run < 1) {
        sweat.current.position.y = 0.45 - run * 0.4
        sweat.current.scale.setScalar(Math.min(1, run / 0.15, (1 - run) / 0.15))
      }
    }
    if (leftEye.current && rightEye.current) {
      const open = Math.max(0.1, Math.min(eyeOpen(t), 1 - heft * 0.9))
      leftEye.current.scale.y = open
      rightEye.current.scale.y = open
    }
  })

  return (
    // The shapes and materials are shared by every copy, so they must outlive this one.
    <group dispose={null}>
      {[1, -1].map((side) => (
        <group key={side}>
          <Part shape={READER.leg} material={look.tights} position={[side * 0.32, 0.82, 0]} />
          <Part shape={READER.shoe} material={look.shoes} position={[side * 0.32, 0.14, 0.1]} />
        </group>
      ))}
      <group ref={skirt}>
        <Part shape={READER.skirt} material={look.dress} />
      </group>

      <group ref={upper} position={[0, READER_HIPS, 0]}>
        <Part shape={READER.bodice} material={look.dress} position={[0, 1.75 - READER_HIPS, 0]} />
        {[1, -1].map((side) => (
          <Part key={side} shape={READER.collar} material={look.collar} position={[side * 0.2, 2.47 - READER_HIPS, 0.45]} rotation={[-0.6, side * 0.35, -side * 0.3]} />
        ))}

        {/* Both arms round the book, and the book, go up together when she hefts it. */}
        <group ref={load}>
          {[1, -1].map((side) => (
            <group key={side} position={[side * SHOULDER.x, SHOULDER.y, SHOULDER.z]} rotation={[ARM_TURN.x, 0, side * ARM_TURN.z]}>
              <Part shape={READER.arm} material={look.dress} />
              <Part shape={READER.hand} material={look.skin} position={[0, -READER.reach, 0]} />
            </group>
          ))}
          <group position={[0, 1.6 - READER_HIPS, 1.1]} rotation={[-0.15, 0, 0]}>
            {[1, -1].map((side) => (
              <Part key={side} shape={READER.book.cover} material={look.cover} position={[0, 0, side * READER.book.coverZ]} />
            ))}
            <Part shape={READER.book.spine} material={look.cover} position={[-(BOOK.width / 2) + 0.04, 0, 0]} />
            <Part shape={READER.book.pages} material={look.pages} position={[0.03, 0, 0]} />
            <Part shape={READER.book.emblem} material={look.gold} position={[0.05, 0.12, BOOK.depth / 2 + 0.02]} />
            <Part shape={READER.book.title} material={look.gold} position={[0.05, -0.3, BOOK.depth / 2 + 0.02]} />
            {[0.42, -0.42].map((y) => (
              <Part key={y} shape={READER.book.band} material={look.gold} position={[-(BOOK.width / 2) + 0.03, y, 0]} />
            ))}
          </group>
        </group>

        <group ref={head} position={[0, READER_HEAD_Y - READER_HIPS, 0]}>
          <Part shape={READER.head} material={look.skin} />
          <Part shape={READER.hairTop} material={look.hair} />
          <Part shape={READER.hairSides} material={look.hair} />
          <mesh geometry={READER.hairSides.fill} material={look.hairInside} />
          <group position={[0, 1.2, -0.25]}>
            <Part shape={READER.bun} material={look.hair} />
            {/* A pencil stuck through the bun, as if she had put it there and forgotten it. */}
            <group rotation={[0.2, 0, 1.05]}>
              <Part shape={READER.pencil} material={look.pencil} />
              <Part shape={READER.pencilTip} material={look.wood} />
              <Part shape={READER.eraser} material={look.eraser} />
            </group>
          </group>

          <mesh ref={leftEye} geometry={READER.eye} material={INK_MATERIAL} position={[0.36, 0, 0.925]} rotation={[0, 0.36, 0]}>
            <mesh geometry={READER.shine} material={SHINE_MATERIAL} position={[-0.035, 0.07, 0.045]} />
          </mesh>
          <mesh ref={rightEye} geometry={READER.eye} material={INK_MATERIAL} position={[-0.36, 0, 0.925]} rotation={[0, -0.36, 0]}>
            <mesh geometry={READER.shine} material={SHINE_MATERIAL} position={[-0.035, 0.07, 0.045]} />
          </mesh>
          {[1, -1].map((side) => (
            <group key={side}>
              {/* Brows raised in the middle: friendly, and a little worn out. */}
              <mesh geometry={READER.brow} material={INK_MATERIAL} position={[side * 0.34, 0.32, 0.9]} rotation={[-0.3, side * 0.35, -side * 0.22]} />
              <mesh geometry={READER.blush} material={BLUSH_MATERIAL} position={[side * 0.56, -0.17, 0.8]} rotation={[0, side * 0.6, 0]} />
            </group>
          ))}
          <mesh ref={mouth} geometry={READER.mouth} material={MOUTH_MATERIAL} position={[0, -0.34, 0.925]} rotation={[0.35, 0, 0]} />

          <group ref={sweat} position={[-0.78, 0.45, 0.72]} rotation={[0, -0.8, 0.2]}>
            <Part shape={READER.sweat} material={look.sweat} />
          </group>
        </group>
      </group>
    </group>
  )
}
