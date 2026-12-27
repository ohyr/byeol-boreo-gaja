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
    }
    const twinkle = (time: number) => {
      draw(time)
      frame = requestAnimationFrame(twinkle)
    }

    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio, 2)
      element.width = element.clientWidth * ratio
      element.height = element.clientHeight * ratio
      draw(performance.now())
    }
    // The canvas changes size without the window when an on-screen keyboard comes or goes, and a sky drawn for the
    // small page would be stretched over the full one. The window tells when it moves to a sharper screen.
    const observer = new ResizeObserver(fit)
    observer.observe(element)
    window.addEventListener('resize', fit)
    // Emptied when the browser's graphics process dies. Chrome tells the canvas, Safari only a 3D scene on the page.
    element.addEventListener('contextrestored', fit)
    window.addEventListener('webglcontextrestored', fit, true)
    if (!still) frame = requestAnimationFrame(twinkle)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', fit)
      element.removeEventListener('contextrestored', fit)
      window.removeEventListener('webglcontextrestored', fit, true)
    }
  }, [count])

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
}
