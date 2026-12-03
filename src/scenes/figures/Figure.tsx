import { MathUtils } from 'three'
import type { FigureSpot } from './figure-spot'
import { LittleAstronaut } from './LittleAstronaut'
import { MagicianRabbit } from './MagicianRabbit'

/** A figure built in code, standing in one place and moving on its own. */
export function Figure({ spot }: { spot: FigureSpot }) {
  const [x, , z] = spot.position
  // Each starts somewhere else in its moves, so two of a kind do not move in step.
  const phase = Math.abs(x * 0.37 + z * 0.11) % 10

  return (
    <group position={spot.position} rotation={[0, MathUtils.degToRad(spot.facingDeg), 0]} scale={spot.scale}>
      {spot.figure === 'magician-rabbit' ? <MagicianRabbit phase={phase} /> : <LittleAstronaut phase={phase} />}
    </group>
  )
}
