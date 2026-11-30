import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BackSide, CanvasTexture, SRGBColorSpace, type Mesh } from 'three'
import type { Vec3 } from '@/scenes/shared/placement'

/** Small seeded generator, so the planet looks the same on every visit. */
function generator(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Paints a stylised Earth: oceans, a handful of continents, ice caps and clouds. It is drawn rather
 * than photographed so the project ships no picture whose origin it cannot name.
 */
function paintEarth(): CanvasTexture {
  const width = 1024
  const height = 512
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  const random = generator(20220527)

  if (context) {
    const ocean = context.createLinearGradient(0, 0, 0, height)
    ocean.addColorStop(0, '#0c3b8c')
    ocean.addColorStop(0.5, '#1766c2')
    ocean.addColorStop(1, '#0c3b8c')
    context.fillStyle = ocean
    context.fillRect(0, 0, width, height)

    // Draws a blob three times so shapes crossing the left or right edge wrap around the globe.
    const blob = (x: number, y: number, rx: number, ry: number) => {
      for (const shift of [-width, 0, width]) {
        context.beginPath()
        context.ellipse(x + shift, y, rx, ry, random() * Math.PI, 0, Math.PI * 2)
        context.fill()
      }
    }

    const land = ['#3f8f4f', '#5a9a52', '#7fa35a', '#b9a36a']
    for (let continent = 0; continent < 9; continent++) {
      const cx = random() * width
      const cy = height * (0.2 + random() * 0.6)
      for (let part = 0; part < 16; part++) {
        context.fillStyle = land[Math.floor(random() * land.length)] ?? '#3f8f4f'
        blob(cx + (random() - 0.5) * 170, cy + (random() - 0.5) * 110, 14 + random() * 42, 10 + random() * 30)
      }
    }

    context.fillStyle = '#f4f8ff'
    context.fillRect(0, 0, width, 26)
    context.fillRect(0, height - 30, width, 30)
    for (let i = 0; i < 40; i++) {
      blob(random() * width, random() < 0.5 ? 22 + random() * 14 : height - 26 - random() * 14, 20 + random() * 40, 6 + random() * 8)
    }

    context.fillStyle = 'rgba(255, 255, 255, 0.5)'
    for (let i = 0; i < 70; i++) {
      blob(random() * width, height * (0.1 + random() * 0.8), 30 + random() * 70, 4 + random() * 9)
    }
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** The Earth hanging in the lunar sky, slowly turning. */
export function Earth({ position, radius }: { position: Vec3; radius: number }) {
  const globe = useRef<Mesh>(null)
  const texture = useMemo(() => paintEarth(), [])
  useEffect(() => () => texture.dispose(), [texture])

  useFrame((_, delta) => {
    if (globe.current) globe.current.rotation.y += delta * 0.02
  })

  return (
    <group position={position} rotation={[0.2, 0, 0.41]}>
      <mesh ref={globe}>
        <sphereGeometry args={[radius, 64, 48]} />
        <meshStandardMaterial map={texture} roughness={0.85} metalness={0} />
      </mesh>
      {/* a thin shell of air */}
      <mesh scale={1.035}>
        <sphereGeometry args={[radius, 48, 32]} />
        <meshBasicMaterial color="#7fc4ff" transparent opacity={0.16} side={BackSide} depthWrite={false} />
      </mesh>
    </group>
  )
}
