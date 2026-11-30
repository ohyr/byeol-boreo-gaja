import { Hud } from '@/hud/Hud'
import { WorldScene } from '@/scenes/world/WorldScene'

export default function App() {
  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <WorldScene />
      <Hud />
    </main>
  )
}
