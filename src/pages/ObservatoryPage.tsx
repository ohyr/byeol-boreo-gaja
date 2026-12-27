import { Telescope } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PlaceHeader } from '@/components/PlaceHeader'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'

function ChoiceCard({ title, description, to, children }: { title: string; description: string; to: string; children: ReactNode }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border bg-card/90 shadow-xl backdrop-blur">
      <div className="relative aspect-video overflow-hidden bg-background">{children}</div>
      <div className="flex flex-1 flex-col items-center gap-3 p-5 text-center">
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
        <Button size="lg" className="mt-auto px-6" asChild>
          <Link to={to}>보러가기</Link>
        </Button>
      </div>
    </article>
  )
}

/** Inside the observatory: choose between the planetarium and the 360° night sky. */
export default function ObservatoryPage() {
  usePageTitle('천문대')
  return (
    <main className="relative h-full overflow-y-auto">
      <Starfield />
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-4xl flex-col gap-8 page-safe">
        <PlaceHeader title="천문대" subtitle="오늘 밤은 어떤 하늘을 볼까요?" />
        <div className="grid flex-1 content-center gap-6 pb-10 sm:grid-cols-2">
          <ChoiceCard title="Stellarium" description="3D 밤하늘을 웹에서 즐겨보세요!" to="/observatory/stellarium">
            <Starfield count={90} />
            <Telescope aria-hidden className="absolute inset-0 m-auto size-16 text-primary" strokeWidth={1.5} />
          </ChoiceCard>
          <ChoiceCard title="360° Star View" description="실제 밤하늘을 보러 가볼까요?" to="/observatory/panorama">
            <img src="/images/pano-aurora-thumb.webp" alt="" width={800} height={450} className="h-full w-full object-cover" />
          </ChoiceCard>
        </div>
      </div>
    </main>
  )
}
