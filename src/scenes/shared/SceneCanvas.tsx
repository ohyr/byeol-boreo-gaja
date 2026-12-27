import { PerformanceMonitor, Stats } from '@react-three/drei'
import { Canvas, type CanvasProps } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { distrustOldPaint } from './painted-texture'

interface SceneCanvasProps extends Omit<CanvasProps, 'dpr'> {
  /** What the scene shows, for people who cannot see it. */
  label: string
}

/** Sharpest the scene is ever drawn: phones have dense screens and weak GPUs, so they get less. */
function maxDpr(): number {
  const coarse = window.matchMedia('(pointer: coarse)').matches
  return Math.min(window.devicePixelRatio, coarse ? 1.5 : 2)
}

/** `?stats` in the address shows the frame-rate panel while developing. */
const SHOW_STATS = import.meta.env.DEV && new URLSearchParams(window.location.search).has('stats')

/**
 * The canvas every walkable scene is drawn on. It watches the frame rate and trades sharpness for
 * smoothness: on a machine that cannot keep up, the picture gets softer instead of stuttering.
 */
export function SceneCanvas({ label, children, ...props }: SceneCanvasProps) {
  const [limit] = useState(maxDpr)
  const [dpr, setDpr] = useState(limit)
  // Before the scene paints anything of its own: that waits until the canvas has been measured.
  useEffect(distrustOldPaint, [])

  return (
    <Canvas role="img" aria-label={label} dpr={dpr} {...props}>
      <PerformanceMonitor onChange={({ factor }) => setDpr(Math.round((0.75 + (limit - 0.75) * factor) * 10) / 10)} />
      {children}
      {SHOW_STATS && <Stats />}
    </Canvas>
  )
}
