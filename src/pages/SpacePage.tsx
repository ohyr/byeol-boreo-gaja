import { useProgress } from '@react-three/drei'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'
import { SpaceScene } from '@/scenes/museum/SpaceScene'

/** Out through the picture frame, into space. */
export default function SpacePage() {
  usePageTitle('우주 속으로')
  const navigate = useNavigate()
  const { active } = useProgress()
  // Back in the gallery, the player stands in front of the picture they stepped through.
  const back = () => navigate('/museum/gallery', { state: { from: 'space' } })

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <SpaceScene onReturn={back} />

      <div className="hud-safe pointer-events-none absolute inset-0 flex flex-col justify-between">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-primary drop-shadow">우주 속으로</h1>
            <p className="text-xs text-foreground/80 drop-shadow">드래그해서 둘러보고, 우주선을 누르면 갤러리로 돌아가요</p>
          </div>
          <Button variant="secondary" size="lg" className="pointer-events-auto" onClick={back}>
            <ArrowLeft /> 갤러리로 돌아가기
          </Button>
        </header>
        <p className="text-[0.7rem] leading-relaxed text-foreground/60">
          은하: "Need some space?" by Loïc Norgeot (CC BY 4.0), 색과 밝기는 새로 입힘 · 우주선: "Lodos" by WKFO (CC BY-SA 4.0)
        </p>
      </div>

      {active && (
        <p role="status" className="absolute inset-0 flex items-center justify-center bg-background text-sm text-muted-foreground">
          우주로 나가는 중…
        </p>
      )}
    </main>
  )
}
