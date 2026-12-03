// How the moon rabbit pounds, as plain numbers: kept apart from the scene so it can be tested.

/** One stroke: lift the mallet, bring it down, let it bounce, rest a moment. In seconds. */
export const STROKE = { lift: 0.8, fall: 0.18, bounce: 0.22, rest: 0.5 } as const
export const STROKE_LASTS = STROKE.lift + STROKE.fall + STROKE.bounce + STROKE.rest

const smooth = (x: number) => x * x * (3 - 2 * x)

/**
 * Where the mallet is at `time` seconds: `lift` is 0 down in the mortar and 1 raised, and `impact`
 * is 1 the moment it lands and fades to 0 as the dough springs back.
 */
export function pounding(time: number): { lift: number; impact: number } {
  let t = ((time % STROKE_LASTS) + STROKE_LASTS) % STROKE_LASTS
  if (t < STROKE.lift) return { lift: smooth(t / STROKE.lift), impact: 0 }
  t -= STROKE.lift
  // Falling faster and faster, the way something heavy is brought down.
  if (t < STROKE.fall) return { lift: 1 - (t / STROKE.fall) ** 2, impact: 0 }
  t -= STROKE.fall
  const settling = 1 - t / (STROKE.bounce + STROKE.rest)
  if (t < STROKE.bounce) return { lift: 0.08 * Math.sin((t / STROKE.bounce) * Math.PI), impact: settling }
  return { lift: 0, impact: settling }
}
