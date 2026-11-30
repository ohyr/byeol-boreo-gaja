import { MuseumHud } from '@/hud/MuseumHud'
import { GalleryScene } from '@/scenes/museum/GalleryScene'
import { usePageTitle } from '@/hooks/usePageTitle'

/** Museum, second floor. */
export default function GalleryPage() {
  usePageTitle('박물관 2층')
  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <GalleryScene />
      <MuseumHud floor="gallery" />
    </main>
  )
}
