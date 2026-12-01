import { useLocation } from 'react-router'
import { usePageTitle } from '@/hooks/usePageTitle'
import { MuseumHud } from '@/hud/MuseumHud'
import { GalleryScene } from '@/scenes/museum/GalleryScene'

/** Museum, second floor. Back from the scene behind a picture, the player stands in front of it. */
export default function GalleryPage() {
  usePageTitle('박물관 2층')
  const location = useLocation()
  const fromPortal = (location.state as { from?: string } | null)?.from === 'space'

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <GalleryScene fromPortal={fromPortal} />
      <MuseumHud floor="gallery" />
    </main>
  )
}
