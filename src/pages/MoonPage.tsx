import { MoonHud } from '@/hud/MoonHud'
import { createLocalFlagRepository, createSharedFlagRepository } from '@/lib/flags'
import { MoonScene } from '@/scenes/moon/MoonScene'
import { usePageTitle } from '@/hooks/usePageTitle'

// Everyone's flags come from the room server; see src/lib/flags.ts.
const flags = createSharedFlagRepository({ fetch: (...args) => fetch(...args), local: createLocalFlagRepository({ storage: () => localStorage }) })

export default function MoonPage() {
  usePageTitle('달')
  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <MoonScene />
      <MoonHud flags={flags} />
    </main>
  )
}
