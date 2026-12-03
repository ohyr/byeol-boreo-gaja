import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MathUtils, type Group, type Mesh } from 'three'
import { Part } from '@/scenes/avatar/Part'
import { BLUSH_MATERIAL, BODY, INK_MATERIAL, SHAPES, toonMaterial } from '@/scenes/avatar/parts'
import { eyeOpen } from '@/scenes/avatar/pose'
import { liningMaterial, RABBIT, SHINE_MATERIAL } from './figure-parts'
import { PROFESSOR, PROFESSOR_HEAD_Y } from './villager-parts'

const COAT = [BODY, '#b4bdd6'] as const
const VEST = ['#3d4f7c', '#26315a'] as const
const TROUSERS = ['#6d6a74', '#46434e'] as const
const SHOES = ['#6a4429', '#3d2618'] as const
const SKIN = ['#f6d2b0', '#d69b78'] as const
const NOSE = ['#f6b598', '#d8836a'] as const
const HAIR = ['#f4f3ee', '#b3b7c8'] as const
const BOW = ['#d23c4a', '#8e1f2c'] as const
const ROD = ['#d5dae3', '#8a92a3'] as const
const GRIP = ['#3a3f52', '#22253a'] as const

/** Every so often he points the sky out: up, a moment of showing, and down again. In seconds. */
const POINT_EVERY = 6.5
const POINT = { up: 0.55, show: 1.9, down: 0.6 } as const

/** The pointing arm and the pointer in its hand, hanging at rest and raised to the sky. */
const ARM = { rest: [-0.25, -0.12], raised: [-2.5, -0.6] } as const
const WRIST = { rest: -0.75, raised: -0.1 } as const

const smooth = (x: number) => x * x * (3 - 2 * x)

/** How far the pointer is raised at `time`: 0 at rest, 1 pointing at the sky. */
function raisedAt(time: number): number {
  const t = ((time % POINT_EVERY) + POINT_EVERY) % POINT_EVERY
  if (t < POINT.up) return smooth(t / POINT.up)
  if (t < POINT.up + POINT.show) return 1
  if (t < POINT.up + POINT.show + POINT.down) return 1 - smooth((t - POINT.up - POINT.show) / POINT.down)
  return 0
}

/**
 * 오박사, who keeps the observatory: a bald old professor with white tufts round his head, round
 * glasses and a big white moustache, in a white coat over a vest and a red bow tie. One hand on his
 * hip, he raises a pointer to the sky every few seconds, looks up after it, and nods. Origin at the
 * feet, facing +z; `phase` shifts his moves.
 */
export function Professor({ phase = 0 }: { phase?: number }) {
  const body = useRef<Group>(null)
  const arm = useRef<Group>(null)
  const wrist = useRef<Group>(null)
  const head = useRef<Group>(null)
  const curl = useRef<Group>(null)
  const brows = useRef<(Group | null)[]>([])
  const moustache = useRef<(Group | null)[]>([])
  const leftEye = useRef<Mesh>(null)
  const rightEye = useRef<Mesh>(null)
  const time = useRef(phase)

  const look = useMemo(
    () => ({
      coat: toonMaterial(...COAT),
      lining: liningMaterial(...COAT),
      vest: toonMaterial(...VEST),
      trousers: toonMaterial(...TROUSERS),
      shoes: toonMaterial(...SHOES),
      skin: toonMaterial(...SKIN),
      nose: toonMaterial(...NOSE),
      hair: toonMaterial(...HAIR),
      bow: toonMaterial(...BOW),
      rod: toonMaterial(...ROD),
      grip: toonMaterial(...GRIP),
    }),
    [],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    time.current += delta
    const t = time.current
    const raised = raisedAt(t)
    // A little tapping at the sky while he shows it, and a slow "hm, hm" of a nod otherwise.
    const tap = raised * Math.sin(t * 9) * 0.06
    const nod = (1 - raised) * Math.sin(t * 1.1) * 0.05

    if (arm.current) arm.current.rotation.set(MathUtils.lerp(ARM.rest[0], ARM.raised[0], raised) + tap, 0, MathUtils.lerp(ARM.rest[1], ARM.raised[1], raised))
    if (wrist.current) wrist.current.rotation.x = MathUtils.lerp(WRIST.rest, WRIST.raised, raised) + tap
    if (body.current) body.current.rotation.set(-raised * 0.05, raised * 0.12, Math.sin(t * 0.9) * 0.02)
    if (head.current) head.current.rotation.set(-raised * 0.32 + nod, -raised * 0.25 + Math.sin(t * 0.5) * 0.06, Math.sin(t * 0.7) * 0.03)
    if (curl.current) curl.current.rotation.z = Math.sin(t * 3.2) * 0.12 - raised * 0.1
    brows.current.forEach((brow) => {
      if (brow) brow.position.y = 0.36 + raised * 0.06
    })
    // The moustache twitches now and then, the way a thinking man's does.
    const twitch = Math.max(0, Math.sin(t * 2.7)) ** 12 * 0.25
    moustache.current.forEach((half, i) => {
      if (!half) return
      const side = i === 0 ? 1 : -1
      half.rotation.z = side * (0.3 + twitch)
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
      {[1, -1].map((side) => (
        <group key={side}>
          <Part shape={PROFESSOR.leg} material={look.trousers} position={[side * 0.4, 0.85, 0]} />
          <Part shape={PROFESSOR.shoe} material={look.shoes} position={[side * 0.4, 0.17, 0.12]} />
        </group>
      ))}

      <group ref={body}>
        <Part shape={SHAPES.torso} material={look.vest} position={[0, 1.45, 0]} />
        <mesh geometry={PROFESSOR.coat.cloth} material={look.coat} castShadow />
        <mesh geometry={PROFESSOR.coat.cloth} material={look.lining} />
        <mesh geometry={PROFESSOR.coat.edges} material={INK_MATERIAL} />
        <group position={[0, 2.42, 0.52]}>
          {[1, -1].map((side) => (
            <Part key={side} shape={RABBIT.bowWing} material={look.bow} position={[side * 0.17, 0, 0]} rotation={[0, 0, side * 0.2]} />
          ))}
          <Part shape={RABBIT.bowKnot} material={look.bow} position={[0, 0, 0.03]} />
        </group>

        {/* One hand on his hip. */}
        <group position={[0.78, 2.0, 0.05]} rotation={[0.25, 0, 0.55]}>
          <Part shape={SHAPES.arm} material={look.coat} />
          <Part shape={PROFESSOR.hand} material={look.skin} position={[0, -0.86, 0]} />
        </group>
        {/* The other holds the pointer. */}
        <group ref={arm} position={[-0.78, 2.0, 0.05]}>
          <Part shape={SHAPES.arm} material={look.coat} />
          <group position={[0, -0.86, 0]}>
            <Part shape={PROFESSOR.hand} material={look.skin} />
            <group ref={wrist}>
              <Part shape={PROFESSOR.grip} material={look.grip} />
              <Part shape={PROFESSOR.pointer} material={look.rod} />
              <Part shape={PROFESSOR.pointerTip} material={look.bow} position={[0, -PROFESSOR.pointerLength, 0]} />
            </group>
          </group>
        </group>

        <group ref={head} position={[0, PROFESSOR_HEAD_Y, 0]}>
          <Part shape={PROFESSOR.head} material={look.skin} />
          {[1, -1].map((side) => (
            <Part key={side} shape={PROFESSOR.ear} material={look.skin} position={[side * 1.08, 0.02, -0.05]} />
          ))}
          <Part shape={PROFESSOR.hair} material={look.hair} />
          <group ref={curl} position={[0, 1.04, 0.15]}>
            <Part shape={PROFESSOR.curl} material={look.hair} />
          </group>

          <mesh ref={leftEye} geometry={PROFESSOR.eye} material={INK_MATERIAL} position={[0.36, 0.02, 0.95]} rotation={[0, 0.34, 0]}>
            <mesh geometry={PROFESSOR.shine} material={SHINE_MATERIAL} position={[-0.03, 0.06, 0.045]} />
          </mesh>
          <mesh ref={rightEye} geometry={PROFESSOR.eye} material={INK_MATERIAL} position={[-0.36, 0.02, 0.95]} rotation={[0, -0.34, 0]}>
            <mesh geometry={PROFESSOR.shine} material={SHINE_MATERIAL} position={[-0.03, 0.06, 0.045]} />
          </mesh>
          {[1, -1].map((side) => (
            <mesh key={side} geometry={PROFESSOR.rim} material={INK_MATERIAL} position={[side * 0.36, 0.02, 1.03]} rotation={[0, side * 0.34, 0]} />
          ))}
          <mesh geometry={PROFESSOR.bridge} material={INK_MATERIAL} />
          <mesh geometry={PROFESSOR.temples} material={INK_MATERIAL} />
          {[1, -1].map((side, i) => (
            <group
              key={side}
              ref={(brow) => {
                brows.current[i] = brow
              }}
              position={[side * 0.38, 0.36, 0.9]}
              rotation={[-0.3, side * 0.35, side * 0.12]}
            >
              <Part shape={PROFESSOR.brow} material={look.hair} />
            </group>
          ))}

          <Part shape={PROFESSOR.nose} material={look.nose} position={[0, -0.16, 1.0]} />
          {[1, -1].map((side, i) => (
            <group
              key={side}
              ref={(half) => {
                moustache.current[i] = half
              }}
              position={[side * 0.2, -0.34, 0.93]}
              rotation={[0, side * 0.35, side * 0.3]}
            >
              <Part shape={PROFESSOR.moustache} material={look.hair} position={[side * 0.06, 0, 0]} />
            </group>
          ))}
          {[1, -1].map((side) => (
            <mesh key={side} geometry={PROFESSOR.blush} material={BLUSH_MATERIAL} position={[side * 0.62, -0.18, 0.78]} rotation={[0, side * 0.65, 0]} />
          ))}
        </group>
      </group>
    </group>
  )
}
