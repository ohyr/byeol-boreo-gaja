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

/** Shortest signed difference between two angles, in (-PI, PI]. */
export function angleDelta(from: number, to: number): number {
  const delta = (to - from) % (Math.PI * 2)
  if (delta > Math.PI) return delta - Math.PI * 2
  if (delta <= -Math.PI) return delta + Math.PI * 2
  return delta
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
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
      // Arrow keys and space would otherwise scroll the page or press the focused button.
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault()
      keys.add(event.code)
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
