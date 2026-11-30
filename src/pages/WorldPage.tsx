import { Hud } from '@/hud/Hud'
import { WorldScene } from '@/scenes/world/WorldScene'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function WorldPage() {
  usePageTitle('월드')
  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <WorldScene />
      <Hud />
    </main>
  )
}
