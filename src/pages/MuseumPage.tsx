import { useLocation } from 'react-router'
import { MuseumHud } from '@/hud/MuseumHud'
import { MuseumHallScene } from '@/scenes/museum/MuseumHallScene'

/** Museum, first floor. Coming down in the lift puts the player next to it instead of at the door. */
export default function MuseumPage() {
  const location = useLocation()
  const fromLift = (location.state as { from?: string } | null)?.from === 'elevator'

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <MuseumHallScene fromLift={fromLift} />
      <MuseumHud floor="hall" />
    </main>
  )
}
