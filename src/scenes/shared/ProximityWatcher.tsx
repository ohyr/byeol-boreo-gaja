import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Vector3 } from 'three'
import { nearestPoint, type ProximityPoint } from './proximity'

interface ProximityWatcherProps {
  points: readonly ProximityPoint[]
  /** The player's position. */
  tracker: Vector3
  /** Called about ten times a second with the point the player is at, or null. */
  onChange: (id: string | null) => void
}

export function ProximityWatcher({ points, tracker, onChange }: ProximityWatcherProps) {
  const elapsed = useRef(0)

  useFrame((_, delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.1) return
    elapsed.current = 0
    onChange(nearestPoint(points, tracker.x, tracker.z))
  })

  return null
}
