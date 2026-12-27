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
import { distrustOldPaint } from '@/scenes/shared/painted-texture'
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

/** Tells once that the canvas has drawn: two frames in, so the first one's shader work is done. */
function Drawn({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 2) onDrawn()
  })
  return null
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
  const [drawn, setDrawn] = useState(false)
  useEffect(distrustOldPaint, [])

  // Start fetching the world (code and models) while the visitor is choosing, once the preview is up:
  // started earlier, the download and parsing held the preview back on slow phones.
  useEffect(() => {
    if (drawn) void import('@/pages/WorldPage')
  }, [drawn])

  return (
    <main className="relative flex h-full items-center justify-center overflow-hidden p-4 short:p-2">
      <Starfield />
      {/* On a short screen the preview gives way first, then what is above the buttons scrolls: the way on stays in
          view. With a phone held sideways the preview stands on the left instead, beside the choices. */}
      <section className="relative z-10 flex max-h-full w-full max-w-xl flex-col rounded-2xl border bg-card/90 shadow-2xl backdrop-blur low:max-w-3xl low:pl-52">
        <div className="flex flex-col overflow-y-auto px-6 pt-6 short:px-4 short:pt-4">
          <h1 className="text-2xl font-bold">캐릭터 선택하기</h1>
          <p className="mt-1 text-sm text-muted-foreground">{nickname} 님, 목도리 색과 머리 장식을 골라 주세요.</p>

          <div role="radiogroup" aria-label="목도리 색" className="flex flex-wrap justify-center gap-3 pt-5 pb-4 low:gap-2.5">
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

          <div role="radiogroup" aria-label="머리 장식" className="flex flex-wrap justify-center gap-2 pb-5 low:pb-2">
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

          {/* Nothing in the preview is dragged, so unlike on the other canvases a swipe here scrolls. */}
          <div className="relative h-72 min-h-28 overflow-hidden rounded-xl bg-linear-to-b from-secondary to-background low:absolute low:inset-y-4 low:left-4 low:h-auto low:w-48 [&_canvas]:touch-auto">
            {/* The mascot is drawn without the scene's lights; the lamp is for the stand it turns on. */}
            <Canvas dpr={[1, 2]} camera={{ position: [0, 0.3, 14], fov: 32 }}>
              <ambientLight intensity={1.1} />
              <directionalLight position={[4, 8, 6]} intensity={2.2} />
              <Turntable color={color.hex} hat={hat.id} />
              <Drawn onDrawn={() => setDrawn(true)} />
            </Canvas>
            <p
              aria-hidden={drawn}
              className={cn(
                'pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground transition-opacity duration-300',
                drawn ? 'opacity-0' : 'animate-pulse opacity-100',
              )}
            >
              캐릭터를 불러오는 중…
            </p>
          </div>
          <p className="mt-3 text-center text-sm font-medium" aria-live="polite">
            {color.label} 목도리 · {hat.label}
          </p>
        </div>

        <div className="flex items-center justify-between px-6 pt-4 pb-6 short:px-4 short:pb-4">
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
