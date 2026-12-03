import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import { Vector3, type Group, type Mesh } from 'three'
import { DEFAULT_HAT, type HatId } from '@/lib/hat'
import { angleDelta } from '@/scenes/shared/controls'
import { Hat } from './Hat'
import { Part } from './Part'
import { BODY, BODY_SHADE, INK_MATERIAL, SHAPES, TAIL_LENGTHS, toonMaterial } from './parts'
import { eyeOpen, tailLift, tailSwing } from './pose'

export interface AvatarMotion {
  /** 0 standing, 1 walking, above 1 running. */
  speed: number
  grounded: boolean
}

interface AvatarProps {
  motion: RefObject<AvatarMotion>
  scarfColor?: string
  hat?: HatId
}

/** How much each strip of the tail overlaps the one before it, so the joints do not open. */
const TAIL_OVERLAP = 0.1
/** Arms rest a little away from the body. */
const ARM_REST = 0.55

const forward = new Vector3()

/**
 * The player character: the mascot from the project's logo, built from primitives and drawn like
 * the logo (see parts.ts). Origin at the feet, facing +Z. It is animated procedurally, so no clips
 * are needed.
 */
export function Avatar({ motion, scarfColor = '#f5c518', hat = DEFAULT_HAT }: AvatarProps) {
  const root = useRef<Group>(null)
  const upper = useRef<Group>(null)
  const head = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const leftEye = useRef<Mesh>(null)
  const rightEye = useRef<Mesh>(null)
  const tailRoot = useRef<Group>(null)
  const tailMiddle = useRef<Group>(null)
  const tailEnd = useRef<Group>(null)
  const pose = useRef({
    time: 0,
    stride: 0,
    /** 0 standing to 1 walking or faster, eased. */
    walk: 0,
    /** The speed itself, eased: it drives the scarf. */
    pace: 0,
    /** 0 on the ground to 1 in the air, eased. */
    air: 0,
    /** Sideways swing of the tail from turning. */
    swing: 0,
    yaw: null as number | null,
    /** Offsets this avatar's blinking from everyone else's. */
    blinkOffset: null as number | null,
  })

  const skin = useMemo(() => toonMaterial(BODY, BODY_SHADE), [])
  const scarf = useMemo(() => toonMaterial(scarfColor), [scarfColor])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const { speed, grounded } = motion.current
    const state = pose.current
    state.blinkOffset ??= Math.random() * 4
    state.time += delta
    state.walk += (Math.min(speed, 1) - state.walk) * Math.min(1, delta * 10)
    state.pace += (speed - state.pace) * Math.min(1, delta * 5)
    state.air += ((grounded ? 0 : 1) - state.air) * Math.min(1, delta * 12)
    if (speed > 0) state.stride += delta * (7 + speed * 4)

    const { time, walk, pace, air } = state
    const step = Math.sin(state.stride)

    // Which way it faces in the world, to let the scarf lag behind a turn.
    if (root.current && delta > 0) {
      root.current.getWorldDirection(forward)
      const yaw = Math.atan2(forward.x, forward.z)
      const rate = state.yaw === null ? 0 : angleDelta(state.yaw, yaw) / delta
      state.yaw = yaw
      state.swing += (tailSwing(rate) - state.swing) * Math.min(1, delta * 6)
    }

    if (upper.current) {
      upper.current.position.y = Math.abs(Math.cos(state.stride)) * 0.1 * walk + Math.sin(time * 2) * 0.025
      upper.current.rotation.x = 0.08 * walk * Math.min(speed, 1.6) - 0.14 * air
      upper.current.rotation.z = step * 0.04 * walk
    }
    if (head.current) {
      head.current.rotation.x = Math.sin(time * 0.9) * 0.025 - 0.05 * air
      head.current.rotation.z = -step * 0.03 * walk
    }
    // Legs and arms swing in opposite pairs; in the air the arms go up and the legs trail.
    if (leftLeg.current && rightLeg.current) {
      leftLeg.current.rotation.x = -step * 0.75 * walk + 0.35 * air
      rightLeg.current.rotation.x = step * 0.75 * walk - 0.2 * air
    }
    if (leftArm.current && rightArm.current) {
      const raise = ARM_REST + air * 1.25 + Math.sin(time * 2) * 0.03
      leftArm.current.rotation.set(step * 0.9 * walk, 0, raise)
      rightArm.current.rotation.set(-step * 0.9 * walk, 0, -raise)
    }
    if (leftEye.current && rightEye.current) {
      const open = Math.max(0.1, eyeOpen(time + state.blinkOffset))
      leftEye.current.scale.y = open
      rightEye.current.scale.y = open
    }

    // The tail hangs at rest and flies out behind at a run, each strip a beat behind the last.
    // As it lifts it also twists, so its broad side shows from behind and from the side alike.
    const lift = tailLift(pace) + air * 0.3
    const twist = Math.min(1, lift / 1.2) * 0.55
    const flutter = 0.05 + 0.15 * Math.min(pace, 1.8)
    const beat = time * (2.2 + pace * 5)
    if (tailRoot.current) {
      tailRoot.current.rotation.set(lift + Math.sin(beat) * flutter * 0.6, twist, state.swing + Math.sin(time * 1.1) * 0.06)
    }
    if (tailMiddle.current) {
      tailMiddle.current.rotation.set(Math.sin(beat - 1.1) * flutter, twist * 0.7 + Math.sin(beat * 0.5 - 0.6) * (0.12 + flutter), state.swing * 0.5)
    }
    if (tailEnd.current) {
      tailEnd.current.rotation.set(Math.sin(beat - 2.2) * flutter * 1.3, twist * 0.7 + Math.sin(beat * 0.5 - 1.4) * (0.18 + flutter), state.swing * 0.5)
    }
  })

  return (
    // The shapes and materials are shared by every avatar, so they must outlive this one.
    <group ref={root} dispose={null}>
      <group ref={upper}>
        <Part shape={SHAPES.torso} material={skin} position={[0, 1.45, 0]} />
        <Part ref={leftArm} shape={SHAPES.arm} material={skin} position={[0.76, 2.0, 0.05]} rotation={[0, 0, ARM_REST]} />
        <Part ref={rightArm} shape={SHAPES.arm} material={skin} position={[-0.76, 2.0, 0.05]} rotation={[0, 0, -ARM_REST]} />

        <Part shape={SHAPES.scarf} material={scarf} position={[0, 2.42, 0]} />
        {/* The knot sits behind the left shoulder, so the tail shows from the front as well. */}
        <Part shape={SHAPES.knot} material={scarf} position={[0.6, 2.4, -0.74]} rotation={[0, 0.68, 0]} />
        <group ref={tailRoot} position={[0.66, 2.34, -0.82]}>
          <Part shape={SHAPES.tail[0]} material={scarf} />
          <group ref={tailMiddle} position={[0, -TAIL_LENGTHS[0] + TAIL_OVERLAP, 0]}>
            <Part shape={SHAPES.tail[1]} material={scarf} />
            <group ref={tailEnd} position={[0, -TAIL_LENGTHS[1] + TAIL_OVERLAP, 0]}>
              <Part shape={SHAPES.tail[2]} material={scarf} />
            </group>
          </group>
        </group>

        <group ref={head} position={[0, 3.2, 0]}>
          <Part shape={SHAPES.head} material={skin} />
          <mesh ref={leftEye} geometry={SHAPES.eye} material={INK_MATERIAL} position={[0.31, -0.02, 1.06]} rotation={[0, 0.27, 0]} />
          <mesh ref={rightEye} geometry={SHAPES.eye} material={INK_MATERIAL} position={[-0.31, -0.02, 1.06]} rotation={[0, -0.27, 0]} />
          <Hat id={hat} />
        </group>
      </group>
      <Part ref={leftLeg} shape={SHAPES.leg} material={skin} position={[0.42, 0.82, 0]} />
      <Part ref={rightLeg} shape={SHAPES.leg} material={skin} position={[-0.42, 0.82, 0]} />
    </group>
  )
}
