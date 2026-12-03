import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Group } from 'three'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { hatOf, HATS, type HatId } from '@/lib/hat'
import { DEFAULT_SCARF, SCARF_COLORS, scarfColor, type ScarfColorId } from '@/lib/scarf'
import { cn } from '@/lib/utils'
import { Avatar, type AvatarMotion } from '@/scenes/avatar/Avatar'
import { useSessionStore } from '@/store/session'
import { usePageTitle } from '@/hooks/usePageTitle'

function Turntable({ color, hat }: { color: string; hat: HatId }) {
  const group = useRef<Group>(null)
  const motion = useRef<AvatarMotion>({ speed: 0, grounded: true })

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.6
  })

  return (
    <group ref={group} position={[0, -2.9, 0]}>
      <Avatar motion={motion} scarfColor={color} hat={hat} />
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[2.3, 2.5, 0.4, 48]} />
        <meshStandardMaterial color="#2b3157" roughness={0.8} />
      </mesh>
    </group>
  )
}

/** Second step of the way in: pick the colour of the mascot's scarf and what it wears on its head. */
export default function CharacterPage() {
  usePageTitle('캐릭터 선택')
  const navigate = useNavigate()
  const nickname = useSessionStore((session) => session.nickname)
  const saved = useSessionStore((session) => session.scarf)
  const savedHat = useSessionStore((session) => session.hat)
  const chooseLook = useSessionStore((session) => session.chooseLook)
  const [selected, setSelected] = useState<ScarfColorId>(saved ?? DEFAULT_SCARF)
  const [selectedHat, setSelectedHat] = useState<HatId>(hatOf(savedHat).id)
  const color = scarfColor(selected)
  const hat = hatOf(selectedHat)

  // Start fetching the world (code and models) while the visitor is choosing.
  useEffect(() => {
    void import('@/pages/WorldPage')
  }, [])

  return (
    <main className="relative flex h-full items-center justify-center overflow-hidden p-4">
      <Starfield />
      <section className="relative z-10 w-full max-w-xl rounded-2xl border bg-card/90 p-6 shadow-2xl backdrop-blur">
        <h1 className="text-2xl font-bold">캐릭터 선택하기</h1>
        <p className="mt-1 text-sm text-muted-foreground">{nickname} 님, 목도리 색과 머리 장식을 골라 주세요.</p>

        <div role="radiogroup" aria-label="목도리 색" className="flex flex-wrap justify-center gap-3 pt-5 pb-4">
          {SCARF_COLORS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected === option.id}
              aria-label={option.label}
              title={option.label}
              onClick={() => setSelected(option.id)}
              className={cn(
                'size-9 rounded-full border-2 transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring',
                selected === option.id ? 'scale-115 border-primary ring-2 ring-primary/50' : 'border-white/30 hover:scale-105',
              )}
              style={{ backgroundColor: option.hex }}
            />
          ))}
        </div>

        <div role="radiogroup" aria-label="머리 장식" className="flex flex-wrap justify-center gap-2 pb-5">
          {HATS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selectedHat === option.id}
              onClick={() => setSelectedHat(option.id)}
              className={cn(
                'rounded-full border-2 px-3.5 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring',
                selectedHat === option.id ? 'border-primary bg-primary text-primary-foreground' : 'border-white/30 hover:border-white/60',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="h-72 overflow-hidden rounded-xl bg-linear-to-b from-secondary to-background">
          {/* The mascot is drawn without the scene's lights; the lamp is for the stand it turns on. */}
          <Canvas dpr={[1, 2]} camera={{ position: [0, 0.3, 14], fov: 32 }}>
            <ambientLight intensity={1.1} />
            <directionalLight position={[4, 8, 6]} intensity={2.2} />
            <Turntable color={color.hex} hat={hat.id} />
          </Canvas>
        </div>
        <p className="mt-3 text-center text-sm font-medium" aria-live="polite">
          {color.label} 목도리 · {hat.label}
        </p>

        <div className="mt-4 flex items-center justify-between">
          <Button variant="ghost" size="lg" asChild>
            <Link to="/">뒤로</Link>
          </Button>
          <Button
            size="lg"
            className="px-6"
            onClick={() => {
              chooseLook(selected, hat.id)
              navigate('/world')
            }}
          >
            선택하기
          </Button>
        </div>
      </section>
    </main>
  )
}
