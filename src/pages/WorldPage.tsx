import { Hud } from '@/hud/Hud'
import { useWorldRoom } from '@/realtime/useWorldRoom'
import { WorldScene } from '@/scenes/world/WorldScene'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function WorldPage() {
  usePageTitle('월드')
  useWorldRoom()
  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <WorldScene />
      <Hud />
    </main>
  )
}
