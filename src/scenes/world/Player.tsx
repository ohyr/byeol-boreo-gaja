import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useRef, useState } from 'react'
import { MathUtils, Vector3, type Group } from 'three'
import { scarfColor } from '@/lib/scarf'
import { useSessionStore } from '@/store/session'
import { isPaused, useUiStore } from '@/store/ui'
import { Avatar, type AvatarMotion } from '@/scenes/avatar/Avatar'
import { angleDelta, intentToWorld, isRunning, moveIntent, useKeyboard, type MoveIntent } from './controls'
import { playerPosition } from './player-state'
import { PLAYER } from './world-data'

type World = ReturnType<typeof useRapier>['world']
type CharacterController = ReturnType<World['createCharacterController']>

const CAMERA = PLAYER.camera
const IDLE: MoveIntent = { x: 0, z: 0 }
const FEET_OFFSET = PLAYER.capsuleHalfHeight + PLAYER.capsuleRadius
const DRAG_YAW = 0.0045
const DRAG_PITCH = 0.0035

// Scratch vectors reused every frame.
const desired = new Vector3()
const next = new Vector3()
const head = new Vector3()
const boom = new Vector3()

/**
 * The player: a capsule moved by rapier's kinematic character controller (so buildings, curbs and
 * NPCs are solid), with a third-person camera that orbits on drag and pulls in when a wall is in
 * the way. The original had neither collisions nor a body of its own — the model hung off the camera.
 */
export function Player() {
  const body = useRef<RapierRigidBody>(null)
  const avatar = useRef<Group>(null)
  const controller = useRef<CharacterController | null>(null)
  const motion = useRef<AvatarMotion>({ speed: 0, grounded: true })
  // Back from a building: start where the player left the world instead of at the crossing.
  const [spawn] = useState(() => useUiStore.getState().returnPoint ?? PLAYER.spawn)
  const focus = useRef(new Vector3(spawn[0], spawn[1] + CAMERA.height, spawn[2]))
  const state = useRef({
    velocityY: 0,
    grounded: false,
    /** Avatar heading; PI faces -Z, away from the starting camera. */
    facing: Math.PI,
    yaw: 0,
    pitch: CAMERA.pitch as number,
    /** Camera distance the player asked for, and the one in use after wall checks. */
    distance: CAMERA.distance as number,
    boom: CAMERA.distance as number,
  })
  const scarf = useSessionStore((session) => session.scarf)
  const pressed = useKeyboard()
  const { world, rapier } = useRapier()
  const gl = useThree((three) => three.gl)

  useEffect(() => {
    const kcc = world.createCharacterController(0.08)
    kcc.enableAutostep(PLAYER.stepHeight, 0.4, false)
    kcc.enableSnapToGround(PLAYER.stepHeight)
    kcc.setMaxSlopeClimbAngle(MathUtils.degToRad(50))
    kcc.setMinSlopeSlideAngle(MathUtils.degToRad(40))
    controller.current = kcc
    return () => {
      controller.current = null
      world.removeCharacterController(kcc)
    }
  }, [world])

  // Drag (mouse or touch) orbits the camera, the wheel zooms.
  useEffect(() => {
    const element = gl.domElement
    let pointerId: number | null = null
    let lastX = 0
    let lastY = 0

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      pointerId = event.pointerId
      lastX = event.clientX
      lastY = event.clientY
      element.setPointerCapture(event.pointerId)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return
      const view = state.current
      view.yaw -= (event.clientX - lastX) * DRAG_YAW
      view.pitch = MathUtils.clamp(view.pitch + (event.clientY - lastY) * DRAG_PITCH, CAMERA.minPitch, CAMERA.maxPitch)
      lastX = event.clientX
      lastY = event.clientY
    }
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return
      pointerId = null
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
    }
    const onWheel = (event: WheelEvent) => {
      const view = state.current
      view.distance = MathUtils.clamp(view.distance + event.deltaY * 0.02, CAMERA.minDistance + 3, CAMERA.maxDistance)
    }

    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointermove', onPointerMove)
    element.addEventListener('pointerup', onPointerUp)
    element.addEventListener('pointercancel', onPointerUp)
    element.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('pointercancel', onPointerUp)
      element.removeEventListener('wheel', onWheel)
    }
  }, [gl])

  useFrame(({ camera }, rawDelta) => {
    const rigidBody = body.current
    const kcc = controller.current
    if (!rigidBody || !kcc || rigidBody.numColliders() === 0) return
    const collider = rigidBody.collider(0)
    // The character controller sweeps the capsule, so long frames cannot tunnel through walls; the cap
    // only stops a tab that was in the background from teleporting the player when it wakes up.
    const delta = Math.min(rawDelta, 0.1)
    const view = state.current
    const keys = pressed.current
    const paused = isPaused(useUiStore.getState())

    // --- movement
    const intent = paused ? IDLE : moveIntent(keys)
    const moving = intent.x !== 0 || intent.z !== 0
    const running = moving && isRunning(keys)
    const speed = running ? PLAYER.runSpeed : PLAYER.walkSpeed
    const direction = intentToWorld(intent, view.yaw)

    if (view.grounded) {
      // A small downward push keeps the capsule glued to slopes and steps.
      view.velocityY = !paused && keys.has('Space') ? PLAYER.jumpSpeed : -2
    } else {
      view.velocityY = Math.max(view.velocityY + PLAYER.gravity * delta, -90)
    }

    desired.set(direction.x * speed * delta, view.velocityY * delta, direction.z * speed * delta)
    kcc.computeColliderMovement(collider, desired)
    const movement = kcc.computedMovement()
    view.grounded = kcc.computedGrounded()

    const current = rigidBody.translation()
    next.set(current.x + movement.x, current.y + movement.y, current.z + movement.z)
    if (next.y < PLAYER.fallResetY) {
      next.set(...PLAYER.spawn)
      view.velocityY = 0
    }
    rigidBody.setNextKinematicTranslation(next)
    playerPosition.copy(next)

    // --- avatar
    motion.current.speed = moving ? (running ? 1.8 : 1) : 0
    motion.current.grounded = view.grounded
    if (moving) {
      const heading = Math.atan2(direction.x, direction.z)
      view.facing += angleDelta(view.facing, heading) * Math.min(1, delta * 12)
    }
    if (avatar.current) avatar.current.rotation.y = view.facing

    // --- camera
    head.set(next.x, next.y + CAMERA.height, next.z)
    focus.current.lerp(head, 1 - Math.exp(-16 * delta))
    const cosPitch = Math.cos(view.pitch)
    boom.set(Math.sin(view.yaw) * cosPitch, Math.sin(view.pitch), Math.cos(view.yaw) * cosPitch)
    const hit = world.castRay(new rapier.Ray(focus.current, boom), view.distance, true, undefined, undefined, collider)
    const reach = hit ? Math.max(CAMERA.minDistance, hit.timeOfImpact - 0.8) : view.distance
    // Pull in at once when something blocks the view, ease back out when it clears.
    view.boom = reach < view.boom ? reach : MathUtils.damp(view.boom, reach, 5, delta)
    camera.position.copy(focus.current).addScaledVector(boom, view.boom)
    camera.lookAt(focus.current)
  })

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={spawn}>
      <CapsuleCollider args={[PLAYER.capsuleHalfHeight, PLAYER.capsuleRadius]} />
      <group ref={avatar} position={[0, -FEET_OFFSET, 0]} rotation={[0, Math.PI, 0]}>
        <Avatar motion={motion} scarfColor={scarfColor(scarf).hex} />
      </group>
    </RigidBody>
  )
}
