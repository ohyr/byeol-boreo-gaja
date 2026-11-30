import type { MoveIntent } from './controls'

/**
 * What the on-screen controls are asking for right now. The touch HUD writes it and the player
 * reads it every frame; like the keyboard state, it changes too often to live in React.
 */
export const touchInput: { move: MoveIntent; jump: boolean } = {
  move: { x: 0, z: 0 },
  jump: false,
}

export function releaseTouchInput(): void {
  touchInput.move = { x: 0, z: 0 }
  touchInput.jump = false
}
