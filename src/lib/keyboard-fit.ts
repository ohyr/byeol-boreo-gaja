/** Less than this between the layout and the visible height is a toolbar, not an on-screen keyboard. */
export const KEYBOARD_MIN_HEIGHT = 120

/**
 * Room for the line being typed. Safari says less than there is when a phone is turned on its side with the keyboard
 * up: 9px on an iPhone SE, where 41px can be seen.
 */
const ONE_LINE = 40

export interface VisualBox {
  height: number
  offsetTop: number
  scale: number
}

/**
 * Where the app should sit while an on-screen keyboard is up: exactly over the part of the screen
 * still visible. Phones keep the page its full height and slide it up under the keyboard, which
 * pushes the top of the page off screen; fitting the app into the visible part keeps all of it in
 * view. Null when there is no keyboard, or when the page is pinch-zoomed (then the visible part is
 * small for another reason, and the page should be left alone).
 */
export function keyboardFit(layoutHeight: number, visual: VisualBox): { top: number; height: number } | null {
  if (Math.abs(visual.scale - 1) > 0.01) return null
  if (layoutHeight - visual.height < KEYBOARD_MIN_HEIGHT) return null
  return { top: Math.max(0, visual.offsetTop), height: Math.max(ONE_LINE, visual.height) }
}
