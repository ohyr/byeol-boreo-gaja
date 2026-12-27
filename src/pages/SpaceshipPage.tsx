import { Link } from 'react-router'
import { PlaceHeader } from '@/components/PlaceHeader'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { usePageTitle } from '@/hooks/usePageTitle'

interface Destination {
  id: string
  name: string
  distance: string
  /** Route to fly to, or null while the place is not built. */
  route: string | null
  /** Tailwind classes that paint the planet with gradients. */
  look: string
}

// The three destinations of the 2022 version. (Its card gave Mars as 2.25 million km away; the
// average is a hundred times that.)
const DESTINATIONS: readonly Destination[] = [
  {
    id: 'moon',
    name: '달',
    distance: '약 38만 4천 km',
    route: '/moon',
    look: 'bg-[radial-gradient(circle_at_32%_30%,#f4f4f5,#a1a1aa_55%,#52525b)] shadow-[inset_-18px_-14px_30px_rgba(0,0,0,0.55)]',
  },
  {
    id: 'mars',
    name: '화성',
    distance: '평균 약 2억 2,500만 km',
    route: null,
    look: 'bg-[radial-gradient(circle_at_32%_30%,#fdba74,#c2410c_55%,#7c2d12)] shadow-[inset_-18px_-14px_30px_rgba(0,0,0,0.55)]',
  },
  {
    id: 'sun',
    name: '태양',
    distance: '약 1억 4,960만 km',
    route: null,
    look: 'bg-[radial-gradient(circle_at_50%_50%,#fef9c3,#facc15_45%,#ea580c)] shadow-[0_0_60px_rgba(250,204,21,0.55)]',
  },
]

/** Aboard the spaceship: pick where to fly. Only the moon is open, as in 2022. */
export default function SpaceshipPage() {
  usePageTitle('우주선')
  return (
    <main className="relative h-full overflow-y-auto">
      <Starfield />
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-5xl flex-col gap-8 page-safe">
        <PlaceHeader title="우주선" subtitle="어디로 떠나 볼까요?" />
        <ul className="grid flex-1 content-center gap-6 pb-10 sm:grid-cols-3">
          {DESTINATIONS.map((destination) => (
            <li key={destination.id} className="flex flex-col items-center gap-4 rounded-2xl border bg-card/90 p-6 text-center shadow-xl backdrop-blur">
              <div aria-hidden className={cn('my-4 size-36 rounded-full', destination.look)} />
              <h2 className="text-2xl font-bold">{destination.name}</h2>
              <p className="text-sm text-muted-foreground">지구로부터의 거리 : {destination.distance}</p>
              {destination.route ? (
                <Button size="lg" className="mt-auto w-full" asChild>
                  <Link to={destination.route}>우주선에 탑승하기</Link>
                </Button>
              ) : (
                <Button size="lg" className="mt-auto w-full" disabled>
                  준비 중
                </Button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
