import { MoonHud } from '@/hud/MoonHud'
import { createLocalFlagRepository } from '@/lib/flags'
import { MoonScene } from '@/scenes/moon/MoonScene'

// Flags stay in this browser until the shared store exists; see src/lib/flags.ts.
const flags = createLocalFlagRepository({ storage: localStorage })

export default function MoonPage() {
  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <MoonScene />
      <MoonHud flags={flags} />
    </main>
  )
}
