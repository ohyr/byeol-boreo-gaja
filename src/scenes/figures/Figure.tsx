import { MathUtils } from 'three'
import type { FigureSpot } from './figure-spot'
import { LittleAstronaut } from './LittleAstronaut'
import { MagicianRabbit } from './MagicianRabbit'
import { MoonRabbit } from './MoonRabbit'
import { Professor } from './Professor'
import { QuokkaGuide } from './QuokkaGuide'
import { Reader } from './Reader'

const BODIES = {
  'magician-rabbit': MagicianRabbit,
  'little-astronaut': LittleAstronaut,
  'moon-rabbit': MoonRabbit,
  professor: Professor,
  reader: Reader,
  'quokka-guide': QuokkaGuide,
} as const

/** A figure built in code, standing in one place and moving on its own. */
export function Figure({ spot }: { spot: FigureSpot }) {
  const Body = BODIES[spot.figure]
  const [x, , z] = spot.position
  // Each starts somewhere else in its moves, so two of a kind do not move in step.
  const phase = Math.abs(x * 0.37 + z * 0.11) % 10

  return (
    <group position={spot.position} rotation={[0, MathUtils.degToRad(spot.facingDeg), 0]} scale={spot.scale}>
      <Body phase={phase} />
    </group>
  )
}
