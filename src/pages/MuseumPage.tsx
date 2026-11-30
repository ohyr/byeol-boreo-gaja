import { useLocation } from 'react-router'
import { MuseumHud } from '@/hud/MuseumHud'
import { MuseumHallScene } from '@/scenes/museum/MuseumHallScene'
import { usePageTitle } from '@/hooks/usePageTitle'

/** Museum, first floor. Coming down in the lift puts the player next to it instead of at the door. */
export default function MuseumPage() {
  usePageTitle('박물관 1층')
  const location = useLocation()
  const fromLift = (location.state as { from?: string } | null)?.from === 'elevator'

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <MuseumHallScene fromLift={fromLift} />
      <MuseumHud floor="hall" />
    </main>
  )
}
