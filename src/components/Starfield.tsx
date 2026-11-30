import { useEffect, useRef } from 'react'

interface Star {
  x: number
  y: number
  radius: number
  phase: number
  speed: number
}

/** Twinkling night sky drawn on a 2D canvas: the backdrop of the pages outside the 3D world. */
export function Starfield({ count = 240 }: { count?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const stars: Star[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      radius: 0.4 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.3,
    }))
    let frame = 0

    const draw = (time: number) => {
      const { width, height } = element
      const ratio = element.clientWidth > 0 ? width / element.clientWidth : 1
      context.clearRect(0, 0, width, height)
      context.fillStyle = '#ffffff'
      for (const star of stars) {
        context.globalAlpha = still ? 0.8 : 0.5 + 0.5 * Math.sin((time / 1000) * star.speed + star.phase)
        context.beginPath()
        context.arc(star.x * width, star.y * height, star.radius * ratio, 0, Math.PI * 2)
        context.fill()
      }
      if (!still) frame = requestAnimationFrame(draw)
    }
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2)
      element.width = element.clientWidth * ratio
      element.height = element.clientHeight * ratio
      if (still) draw(0)
    }

    resize()
    if (!still) frame = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [count])

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
}
