import { BookOpen, Rocket, Satellite, Sparkles, Telescope, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { PlaceHeader } from '@/components/PlaceHeader'
import { Starfield } from '@/components/Starfield'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useSessionStore } from '@/store/session'

const PLACES: readonly { to: string; name: string; blurb: string; icon: LucideIcon }[] = [
  { to: '/observatory', name: '천문대', blurb: '별과 오로라 보러 가기', icon: Telescope },
  { to: '/library', name: '도서관', blurb: '우주 이야기 읽기', icon: BookOpen },
  { to: '/horoscope', name: '별자리 운세', blurb: '오늘의 운세 보기', icon: Sparkles },
  { to: '/museum', name: '인공위성 박물관', blurb: '우주 망원경과 천체 사진 보기', icon: Satellite },
  { to: '/spaceship', name: '우주선', blurb: '달로 우주여행 하기', icon: Rocket },
]

/**
 * Every place in one list, as the 2022 version's world map had it. It is the way in for anyone who
 * would rather not, or cannot, walk the 3D town to get somewhere.
 */
export default function WorldMapPage() {
  usePageTitle('장소 바로가기')
  const nickname = useSessionStore((session) => session.nickname)

  return (
    <main className="relative h-full overflow-y-auto">
      <Starfield />
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
        <PlaceHeader title="장소 바로가기" subtitle={`${nickname} 님 반가워요! 어디로 갈까요?`} backLabel="월드로 걸어가기" />
        <ul className="grid gap-3 pb-8">
          {PLACES.map((place) => (
            <li key={place.to}>
              <Link
                to={place.to}
                className="flex items-center gap-4 rounded-2xl border bg-card/90 p-4 shadow-lg backdrop-blur transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <place.icon aria-hidden className="size-6" />
                </span>
                <span>
                  <span className="block text-lg font-bold">{place.name}</span>
                  <span className="block text-sm text-muted-foreground">{place.blurb}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
