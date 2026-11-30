import { useAmbientSound } from '@/audio/useAmbientSound'
import { Hud } from '@/hud/Hud'
import { WorldScene } from '@/scenes/world/WorldScene'

export default function WorldPage() {
  useAmbientSound()

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <WorldScene />
      <Hud />
    </main>
  )
}
