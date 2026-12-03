// How the mascot moves, as plain numbers: kept apart from the scene so it can be tested.

/**
 * How far the scarf's tail lifts from hanging straight down, in radians. `pace` is 0 standing,
 * 1 walking and about 1.8 running: the faster, the closer the tail flies to level.
 */
export function tailLift(pace: number): number {
  return 0.18 + 1.2 * (1 - Math.exp(-1.6 * Math.max(0, pace)))
}

/** How far the tail swings sideways while the avatar turns: it lags behind the turn. */
export function tailSwing(yawRate: number): number {
  return Math.max(-0.7, Math.min(0.7, -yawRate * 0.14))
}

const BLINK_EVERY = 4.2
const BLINK_LASTS = 0.14

/** How open the eyes are at `time` seconds: 1 open, 0 shut, shut for a moment every few seconds. */
export function eyeOpen(time: number): number {
  const phase = ((time % BLINK_EVERY) + BLINK_EVERY) % BLINK_EVERY
  return phase >= BLINK_LASTS ? 1 : Math.abs(phase / (BLINK_LASTS / 2) - 1)
}
