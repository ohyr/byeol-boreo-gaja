import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Group } from 'three'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { DEFAULT_SCARF, SCARF_COLORS, scarfColor, type ScarfColorId } from '@/lib/scarf'
import { cn } from '@/lib/utils'
import { Avatar, type AvatarMotion } from '@/scenes/avatar/Avatar'
import { useSessionStore } from '@/store/session'
import { usePageTitle } from '@/hooks/usePageTitle'

function Turntable({ color }: { color: string }) {
  const group = useRef<Group>(null)
  const motion = useRef<AvatarMotion>({ speed: 0, grounded: true })

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.6
  })

  return (
    <group ref={group} position={[0, -2.5, 0]}>
      <Avatar motion={motion} scarfColor={color} />
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[2.3, 2.5, 0.4, 48]} />
        <meshStandardMaterial color="#2b3157" roughness={0.8} />
      </mesh>
    </group>
  )
}

/** Second step of the way in: pick the colour of the mascot's scarf. */
export default function CharacterPage() {
  usePageTitle('캐릭터 선택')
  const navigate = useNavigate()
  const nickname = useSessionStore((session) => session.nickname)
  const saved = useSessionStore((session) => session.scarf)
  const chooseScarf = useSessionStore((session) => session.chooseScarf)
  const [selected, setSelected] = useState<ScarfColorId>(saved ?? DEFAULT_SCARF)
  const color = scarfColor(selected)

  // Start fetching the world (code and models) while the visitor is choosing.
  useEffect(() => {
    void import('@/pages/WorldPage')
  }, [])

  return (
    <main className="relative flex h-full items-center justify-center overflow-hidden p-4">
      <Starfield />
      <section className="relative z-10 w-full max-w-xl rounded-2xl border bg-card/90 p-6 shadow-2xl backdrop-blur">
        <h1 className="text-2xl font-bold">캐릭터 선택하기</h1>
        <p className="mt-1 text-sm text-muted-foreground">{nickname} 님, 목도리 색을 골라 주세요.</p>

        <div role="radiogroup" aria-label="목도리 색" className="flex flex-wrap justify-center gap-3 py-5">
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

        <div className="h-72 overflow-hidden rounded-xl bg-linear-to-b from-secondary to-background">
          <Canvas dpr={[1, 2]} camera={{ position: [0, 0.3, 12.5], fov: 32 }}>
            <ambientLight intensity={1.1} />
            <directionalLight position={[4, 8, 6]} intensity={2.2} />
            <Turntable color={color.hex} />
          </Canvas>
        </div>
        <p className="mt-3 text-center text-sm font-medium" aria-live="polite">
          {color.label} 목도리
        </p>

        <div className="mt-4 flex items-center justify-between">
          <Button variant="ghost" size="lg" asChild>
            <Link to="/">뒤로</Link>
          </Button>
          <Button
            size="lg"
            className="px-6"
            onClick={() => {
              chooseScarf(selected)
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
