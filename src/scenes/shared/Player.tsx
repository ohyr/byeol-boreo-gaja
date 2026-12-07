import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useRef, type ReactNode } from 'react'
import { MathUtils, Vector3, type Group } from 'three'
import { exposeDebug } from '@/lib/debug'
import { scarfColor } from '@/lib/scarf'
import { Avatar, type AvatarMotion } from '@/scenes/avatar/Avatar'
import { useSessionStore } from '@/store/session'
import {
  angleDelta,
  combineIntent,
  intentToWorld,
  jumpPress,
  moveIntent,
  pinchDistance,
  useKeyboard,
  wantsJump,
  wantsRun,
  type MoveIntent,
} from './controls'
import { takeCameraAim, yawToward } from './camera-aim'
import { PACE_STRIDE, PLAYER, PLAYER_FEET_OFFSET, type PlayerPace } from './player-config'
import { touchInput } from './touch-input'

type World = ReturnType<typeof useRapier>['world']
type CharacterController = ReturnType<World['createCharacterController']>

const CAMERA = PLAYER.camera
const IDLE: MoveIntent = { x: 0, z: 0 }
const FEET_OFFSET = PLAYER_FEET_OFFSET
const DRAG_YAW = 0.0045
const DRAG_PITCH = 0.0035

// Scratch vectors reused every frame.
const desired = new Vector3()
const next = new Vector3()
const head = new Vector3()
const boom = new Vector3()

interface PlayerProps {
  /** Where the capsule's centre starts. */
  spawn: readonly [number, number, number]
  /** Size of the character relative to the main world; every length in PLAYER is multiplied by it. */
  scale?: number
  /** Direction the camera looks in at the start; 0 is down -Z. */
  yaw?: number
  /** How far the camera looks down at the start; scenes with tall things to see start lower. */
  pitch?: number
  /** How strongly the player is pulled down compared to the town; the moon uses a fraction. */
  gravityScale?: number
  /** Receives the capsule's centre every frame, for anything that follows the player. */
  tracker: Vector3
  /** The player stands still while this returns true (a dialog is open, say). */
  isPaused: () => boolean
  /** Told every frame which way the avatar faces and how fast it goes, for showing it to other people. */
  onMotion?: (facing: number, pace: PlayerPace) => void
  /** Things that float over the player's head (a chat bubble); placed from the feet, not turned with the avatar. */
  overhead?: ReactNode
}

/**
 * The player: a capsule moved by rapier's kinematic character controller (so walls, curbs and
 * NPCs are solid), with a third-person camera that orbits on drag and pulls in when a wall is in
 * the way. The original had neither collisions nor a body of its own — the model hung off the camera.
 */
export function Player({ spawn, scale = 1, yaw = 0, pitch = CAMERA.pitch, gravityScale = 1, tracker, isPaused, onMotion, overhead }: PlayerProps) {
  const body = useRef<RapierRigidBody>(null)
  const avatar = useRef<Group>(null)
  const controller = useRef<CharacterController | null>(null)
  const motion = useRef<AvatarMotion>({ speed: 0, grounded: true })
  /** Where the camera is swinging to after an aimCamera() call; a drag takes over from it. */
  const turn = useRef<{ yaw: number; pitch: number } | null>(null)
  const focus = useRef(new Vector3(spawn[0], spawn[1] + CAMERA.height * scale, spawn[2]))
  const state = useRef({
    velocityY: 0,
    grounded: false,
    /** Avatar heading; starts facing away from the camera. */
    facing: yaw + Math.PI,
    yaw,
    pitch: pitch as number,
    /** Camera distance the player asked for, and the one in use after wall checks. */
    distance: CAMERA.distance * scale,
    boom: CAMERA.distance * scale,
  })
  const scarf = useSessionStore((session) => session.scarf)
  const hat = useSessionStore((session) => session.hat)
  const pressed = useKeyboard()
  const { world, rapier } = useRapier()
  const gl = useThree((three) => three.gl)

  useEffect(() => {
    const kcc = world.createCharacterController(0.08 * scale)
    kcc.enableAutostep(PLAYER.stepHeight * scale, 0.4 * scale, false)
    kcc.enableSnapToGround(PLAYER.stepHeight * scale)
    kcc.setMaxSlopeClimbAngle(MathUtils.degToRad(50))
    kcc.setMinSlopeSlideAngle(MathUtils.degToRad(40))
    controller.current = kcc
    return () => {
      controller.current = null
      world.removeCharacterController(kcc)
    }
  }, [world, scale])

  // For browser tests: lets them aim the camera (`window.__byeol.view.yaw = ...`) and put the
  // player somewhere (`window.__byeol.place(x, y, z)`).
  useEffect(() => {
    exposeDebug('view', state.current)
    exposeDebug('place', (x: number, y: number, z: number) => body.current?.setTranslation({ x, y, z }, true))
  }, [])

  // Drag (mouse or one finger) orbits the camera; the wheel, or two fingers pinching, zoom. Fingers
  // on the stick or the buttons never reach the canvas, so walking and looking around can go together.
  useEffect(() => {
    const element = gl.domElement
    /** Fingers on the canvas, where each one is now. */
    const fingers = new Map<number, { x: number; y: number }>()
    let pointerId: number | null = null
    let lastX = 0
    let lastY = 0
    let pinch: { gap: number; distance: number } | null = null

    const fingerGap = () => {
      const [a, b] = [...fingers.values()]
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
    const zoomTo = (wanted: number) => {
      state.current.distance = MathUtils.clamp(wanted, (CAMERA.minDistance + 3) * scale, CAMERA.maxDistance * scale)
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      turn.current = null
      element.setPointerCapture(event.pointerId)
      if (event.pointerType === 'touch') {
        fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
        if (fingers.size >= 2) {
          // A second finger turns the drag into a pinch.
          if (!pinch) pinch = { gap: fingerGap(), distance: state.current.distance }
          pointerId = null
          return
        }
      }
      pointerId = event.pointerId
      lastX = event.clientX
      lastY = event.clientY
    }
    const onPointerMove = (event: PointerEvent) => {
      if (fingers.has(event.pointerId)) fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (pinch) {
        zoomTo(pinchDistance(pinch.distance, pinch.gap, fingerGap()))
        return
      }
      if (event.pointerId !== pointerId) return
      const view = state.current
      view.yaw -= (event.clientX - lastX) * DRAG_YAW
      view.pitch = MathUtils.clamp(view.pitch + (event.clientY - lastY) * DRAG_PITCH, CAMERA.minPitch, CAMERA.maxPitch)
      lastX = event.clientX
      lastY = event.clientY
    }
    const onPointerUp = (event: PointerEvent) => {
      fingers.delete(event.pointerId)
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
      if (pinch) {
        if (fingers.size >= 2) return
        pinch = null
        // The finger still down goes back to turning the camera, from where it is now so the view does not jump.
        const [rest] = [...fingers.entries()]
        pointerId = rest ? rest[0] : null
        if (rest) {
          lastX = rest[1].x
          lastY = rest[1].y
        }
        return
      }
      if (event.pointerId === pointerId) pointerId = null
    }
    const onWheel = (event: WheelEvent) => zoomTo(state.current.distance + event.deltaY * 0.02 * scale)
    // `touch-action: none` is not enough for Safari on iPhone: a pinch the page does not zoom by
    // still opens its tab overview, unless WebKit's own gesture events are cancelled too.
    const keepGesture = (event: Event) => event.preventDefault()
    const keepPinch = (event: TouchEvent) => {
      if (event.touches.length > 1) event.preventDefault()
    }

    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointermove', onPointerMove)
    element.addEventListener('pointerup', onPointerUp)
    element.addEventListener('pointercancel', onPointerUp)
    element.addEventListener('wheel', onWheel, { passive: true })
    element.addEventListener('gesturestart', keepGesture)
    element.addEventListener('gesturechange', keepGesture)
    element.addEventListener('touchmove', keepPinch, { passive: false })
    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('pointercancel', onPointerUp)
      element.removeEventListener('wheel', onWheel)
      element.removeEventListener('gesturestart', keepGesture)
      element.removeEventListener('gesturechange', keepGesture)
      element.removeEventListener('touchmove', keepPinch)
    }
  }, [gl, scale])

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
    const paused = isPaused()

    // --- movement
    // Keys give all-or-nothing input; the on-screen stick is analogue and sets the pace by how far it is pushed.
    const intent = paused ? IDLE : combineIntent(moveIntent(keys), touchInput.move)
    const push = Math.hypot(intent.x, intent.z)
    const moving = push > 0
    const running = moving && wantsRun(keys, touchInput.move)
    const speed = (running ? PLAYER.runSpeed : PLAYER.walkSpeed) * scale
    const direction = intentToWorld(intent, view.yaw)
    const jumping = !paused && wantsJump(keys.has('Space') || touchInput.jump, jumpPress.at, performance.now())

    if (view.grounded) {
      // A small downward push keeps the capsule glued to slopes and steps.
      view.velocityY = (jumping ? PLAYER.jumpSpeed : -2) * scale
      // A remembered press is used up by the jump it asked for.
      if (jumping) jumpPress.at = Number.NEGATIVE_INFINITY
    } else {
      view.velocityY = Math.max(view.velocityY + PLAYER.gravity * gravityScale * scale * delta, -PLAYER.terminalSpeed * scale)
    }

    desired.set(direction.x * speed * delta, view.velocityY * delta, direction.z * speed * delta)
    kcc.computeColliderMovement(collider, desired)
    const movement = kcc.computedMovement()
    view.grounded = kcc.computedGrounded()

    const current = rigidBody.translation()
    next.set(current.x + movement.x, current.y + movement.y, current.z + movement.z)
    if (next.y < spawn[1] - PLAYER.fallLimit * scale) {
      next.set(spawn[0], spawn[1], spawn[2])
      view.velocityY = 0
    }
    rigidBody.setNextKinematicTranslation(next)
    tracker.copy(next)

    // --- avatar
    const pace: PlayerPace = moving ? (running ? 2 : 1) : 0
    motion.current.speed = PACE_STRIDE[pace]
    motion.current.grounded = view.grounded
    if (moving) {
      const heading = Math.atan2(direction.x, direction.z)
      view.facing += angleDelta(view.facing, heading) * Math.min(1, delta * 12)
    }
    if (avatar.current) avatar.current.rotation.y = view.facing
    onMotion?.(view.facing, pace)

    // --- camera
    const aim = takeCameraAim()
    if (aim) turn.current = { yaw: view.yaw + angleDelta(view.yaw, yawToward(next, aim)), pitch: MathUtils.clamp(aim.pitch, CAMERA.minPitch, CAMERA.maxPitch) }
    if (turn.current) {
      view.yaw = MathUtils.damp(view.yaw, turn.current.yaw, 3, delta)
      view.pitch = MathUtils.damp(view.pitch, turn.current.pitch, 3, delta)
      if (Math.abs(view.yaw - turn.current.yaw) + Math.abs(view.pitch - turn.current.pitch) < 0.001) turn.current = null
    }
    head.set(next.x, next.y + CAMERA.height * scale, next.z)
    focus.current.lerp(head, 1 - Math.exp(-16 * delta))
    const cosPitch = Math.cos(view.pitch)
    boom.set(Math.sin(view.yaw) * cosPitch, Math.sin(view.pitch), Math.cos(view.yaw) * cosPitch)
    const hit = world.castRay(new rapier.Ray(focus.current, boom), view.distance, true, undefined, undefined, collider)
    const reach = hit ? Math.max(CAMERA.minDistance * scale, hit.timeOfImpact - 0.8 * scale) : view.distance
    // Pull in at once when something blocks the view, ease back out when it clears.
    view.boom = reach < view.boom ? reach : MathUtils.damp(view.boom, reach, 5, delta)
    camera.position.copy(focus.current).addScaledVector(boom, view.boom)
    camera.lookAt(focus.current)
  })

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[spawn[0], spawn[1], spawn[2]]}>
      <CapsuleCollider args={[PLAYER.capsuleHalfHeight * scale, PLAYER.capsuleRadius * scale]} />
      <group ref={avatar} position={[0, -FEET_OFFSET * scale, 0]} rotation={[0, yaw + Math.PI, 0]} scale={scale}>
        <Avatar motion={motion} scarfColor={scarfColor(scarf).hex} hat={hat} />
      </group>
      {overhead && (
        <group position={[0, -FEET_OFFSET * scale, 0]} scale={scale}>
          {overhead}
        </group>
      )}
    </RigidBody>
  )
}
