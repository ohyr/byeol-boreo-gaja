import { MuseumHud } from '@/hud/MuseumHud'
import { GalleryScene } from '@/scenes/museum/GalleryScene'

/** Museum, second floor. */
export default function GalleryPage() {
  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <GalleryScene />
      <MuseumHud floor="gallery" />
    </main>
  )
}
