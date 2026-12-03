import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Link } from 'react-router'
import type { Group } from 'three'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'
import { HATS, type HatId } from '@/lib/hat'
import { SCARF_COLORS } from '@/lib/scarf'
import { Avatar, type AvatarMotion } from '@/scenes/avatar/Avatar'
import { Figure } from '@/scenes/figures/Figure'
import type { FigureId } from '@/scenes/figures/figure-spot'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'

interface Pose {
  caption: string
  speed: number
  grounded: boolean
  scarf: string
  hat: HatId
}

const scarf = (id: (typeof SCARF_COLORS)[number]['id']) => SCARF_COLORS.find((color) => color.id === id)?.hex ?? '#f5c518'

const MOVES: readonly Pose[] = [
  { caption: '서 있기', speed: 0, grounded: true, scarf: scarf('yellow'), hat: 'crown' },
  { caption: '걷기', speed: 1, grounded: true, scarf: scarf('yellow'), hat: 'crown' },
  { caption: '달리기', speed: 1.8, grounded: true, scarf: scarf('yellow'), hat: 'crown' },
  { caption: '점프', speed: 1, grounded: false, scarf: scarf('yellow'), hat: 'crown' },
]

const HAT_SCARVES = [scarf('yellow'), scarf('purple'), scarf('pink'), scarf('blue')]
const WEARS: readonly Pose[] = HATS.map((hat, index) => ({
  caption: hat.label,
  speed: 0,
  grounded: true,
  scarf: HAT_SCARVES[index % HAT_SCARVES.length] ?? scarf('yellow'),
  hat: hat.id,
}))

const SPACING = 5.6

function Stand({ pose, x, y }: { pose: Pose; x: number; y: number }) {
  const turn = useRef<Group>(null)
  const motion = useRef<AvatarMotion>({ speed: pose.speed, grounded: pose.grounded })
  const label = useMemo<LabelOptions>(
    () => ({ width: 384, height: 96, lines: [{ text: pose.caption, size: 46, weight: 700, color: '#1b1f33' }] }),
    [pose.caption],
  )

  useFrame((_, delta) => {
    if (turn.current) turn.current.rotation.y += delta * 0.5
  })

  return (
    <group position={[x, y, 0]}>
      <group ref={turn}>
        <Avatar motion={motion} scarfColor={pose.scarf} hat={pose.hat} />
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[1.9, 2.05, 0.4, 40]} />
          <meshBasicMaterial color="#5c6cae" />
        </mesh>
      </group>
      <Label position={[0, -1.1, 0]} size={[3.2, 0.8]} label={label} transparent />
    </group>
  )
}

/** The townspeople built in the mascot's style, as large as the mascot. */
const FIGURES: readonly { id: FigureId; caption: string }[] = [
  { id: 'magician-rabbit', caption: '권토끼' },
  { id: 'little-astronaut', caption: '이빙빙' },
  { id: 'moon-rabbit', caption: '달토끼' },
  { id: 'professor', caption: '오박사' },
  { id: 'reader', caption: '박배우' },
  { id: 'quokka-guide', caption: '윤쿼카' },
]

function FigureStand({ id, caption, x, y }: { id: FigureId; caption: string; x: number; y: number }) {
  const turn = useRef<Group>(null)
  const label = useMemo<LabelOptions>(
    () => ({ width: 384, height: 96, lines: [{ text: caption, size: 46, weight: 700, color: '#1b1f33' }] }),
    [caption],
  )

  useFrame((_, delta) => {
    if (turn.current) turn.current.rotation.y += delta * 0.35
  })

  return (
    <group position={[x, y, 0]}>
      <group ref={turn}>
        <Figure spot={{ figure: id, position: [0, 0, 0], facingDeg: 0, scale: 1 }} />
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[1.9, 2.05, 0.4, 40]} />
          <meshBasicMaterial color="#5c6cae" />
        </mesh>
      </group>
      <Label position={[0, -1.1, 0]} size={[3.2, 0.8]} label={label} transparent />
    </group>
  )
}

function Row({ poses, y }: { poses: readonly Pose[]; y: number }) {
  return poses.map((pose, index) => <Stand key={pose.caption} pose={pose} x={(index - (poses.length - 1) / 2) * SPACING} y={y} />)
}

/** Development only: the mascot in every pose and with everything it can wear, side by side. */
export default function AvatarLabPage() {
  usePageTitle('캐릭터 시안')

  return (
    <main className="flex h-full flex-col bg-[#9fb0e2]">
      <header className="flex items-center justify-between gap-3 p-4 text-[#1b1f33]">
        <div>
          <h1 className="text-xl font-extrabold">캐릭터 시안</h1>
          <p className="text-sm">개발 중에만 열리는 화면입니다. 위는 움직임, 가운데는 머리 장식, 아래는 코드로 만든 마을 사람들입니다.</p>
        </div>
        <Button variant="secondary" asChild>
          <Link to="/">처음으로</Link>
        </Button>
      </header>
      <div className="min-h-0 flex-1">
        <Canvas dpr={[1, 2]} camera={{ position: [0, -2.6, 58], fov: 26 }}>
          <Row poses={MOVES} y={6.4} />
          <Row poses={WEARS} y={-2.6} />
          {FIGURES.map((figure, index) => (
            <FigureStand key={figure.id} {...figure} x={(index - (FIGURES.length - 1) / 2) * SPACING * 1.2} y={-12.6} />
          ))}
        </Canvas>
      </div>
    </main>
  )
}
