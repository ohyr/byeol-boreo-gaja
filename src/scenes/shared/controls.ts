import { useEffect, useRef, type RefObject } from 'react'

/** Movement the player is asking for, in their own frame: x = right, z = forward. Length is 0 or 1. */
export interface MoveIntent {
  x: number
  z: number
}

const FORWARD = ['KeyW', 'ArrowUp']
const BACK = ['KeyS', 'ArrowDown']
const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']

const any = (pressed: ReadonlySet<string>, codes: readonly string[]) => codes.some((code) => pressed.has(code))

export function moveIntent(pressed: ReadonlySet<string>): MoveIntent {
  const x = Number(any(pressed, RIGHT)) - Number(any(pressed, LEFT))
  const z = Number(any(pressed, FORWARD)) - Number(any(pressed, BACK))
  if (x !== 0 && z !== 0) return { x: x * Math.SQRT1_2, z: z * Math.SQRT1_2 }
  return { x, z }
}

export function isRunning(pressed: ReadonlySet<string>): boolean {
  return pressed.has('ShiftLeft') || pressed.has('ShiftRight')
}

/**
 * Turns an intent into a direction on the ground plane, relative to where the camera looks.
 * With yaw 0 the camera looks down -Z (the direction the original scene started in).
 */
export function intentToWorld(intent: MoveIntent, cameraYaw: number): { x: number; z: number } {
  const sin = Math.sin(cameraYaw)
  const cos = Math.cos(cameraYaw)
  return {
    x: -sin * intent.z + cos * intent.x,
    z: -cos * intent.z - sin * intent.x,
  }
}

/** How far a virtual stick must be pushed before it counts; below this a resting thumb would drift. */
export const STICK_DEAD_ZONE = 0.18
/** Pushing the stick nearly all the way runs. */
export const STICK_RUN_THRESHOLD = 0.9

/**
 * Turns the offset of a virtual stick's knob from its centre (screen pixels, y down) into an intent.
 * Unlike keys, a stick is analogue: the length of the result is how hard it is pushed, 0 to 1.
 */
export function stickIntent(dx: number, dy: number, radius: number): MoveIntent {
  const length = Math.hypot(dx, dy)
  if (radius <= 0 || length / radius < STICK_DEAD_ZONE) return { x: 0, z: 0 }
  const scale = Math.min(1, length / radius) / length
  // Up on the screen is forward.
  return { x: dx * scale, z: -dy * scale }
}

/**
 * Running takes Shift on a keyboard, or the stick pushed nearly all the way. A key held down is
 * always "all the way", so only the stick is measured.
 */
export function wantsRun(pressed: ReadonlySet<string>, stick: MoveIntent): boolean {
  return isRunning(pressed) || Math.hypot(stick.x, stick.z) > STICK_RUN_THRESHOLD
}

/**
 * Camera distance after a two-finger pinch: fingers spread to twice their starting gap bring the
 * camera to half the distance, as if the scene were stretched under them. A gap of zero changes nothing.
 */
export function pinchDistance(startDistance: number, startGap: number, gap: number): number {
  if (startGap <= 0 || gap <= 0) return startDistance
  return startDistance * (startGap / gap)
}

/** How long a press of jump is remembered: a tap shorter than a frame, or one just before landing, still jumps. */
export const JUMP_BUFFER_MS = 150

/** When jump was last pressed (performance.now()), by key or on-screen button. The player clears it on jumping. */
export const jumpPress = { at: Number.NEGATIVE_INFINITY }

/** Whether a player on the ground jumps now: jump is held, or was pressed a moment ago. */
export function wantsJump(held: boolean, pressedAt: number, now: number): boolean {
  return held || now - pressedAt <= JUMP_BUFFER_MS
}

/** The stick wins while it is in use; otherwise the keyboard decides. */
export function combineIntent(keys: MoveIntent, stick: MoveIntent): MoveIntent {
  return stick.x !== 0 || stick.z !== 0 ? stick : keys
}

/** Shortest signed difference between two angles, in (-PI, PI]. */
export function angleDelta(from: number, to: number): number {
  const delta = (to - from) % (Math.PI * 2)
  if (delta > Math.PI) return delta - Math.PI * 2
  if (delta <= -Math.PI) return delta + Math.PI * 2
  return delta
}

/** True while the key press belongs to a text field (the chat box, a form), not to the game. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
}

/** True while the key press is for an open dialog. */
function inDialog(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[role=dialog]') !== null
}

const HANDLED = new Set([...FORWARD, ...BACK, ...LEFT, ...RIGHT, 'Space', 'ShiftLeft', 'ShiftRight'])

/** Tracks which movement keys are held. The set is mutated in place and read every frame. */
export function useKeyboard(): RefObject<Set<string>> {
  const pressed = useRef(new Set<string>())

  useEffect(() => {
    const keys = pressed.current
    const onKeyDown = (event: KeyboardEvent) => {
      // defaultPrevented: an open menu or dialog already used this key (arrow keys in a menu, say).
      if (!HANDLED.has(event.code) || event.defaultPrevented || isTyping(event.target)) return
      keys.add(event.code)
      // In a dialog the arrows scroll and space presses a button, unless space is still held down from jumping.
      if (inDialog(event.target) && !(event.code === 'Space' && event.repeat)) return
      // Arrow keys and space would otherwise scroll the page or press the focused button.
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault()
      if (event.code === 'Space' && !event.repeat) jumpPress.at = performance.now()
    }
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code)
    const release = () => keys.clear()

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', release)
      keys.clear()
    }
  }, [])

  return pressed
}
