import { ArrowLeft, ExternalLink } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { CREDITS } from '@/data/credits'
import { usePageTitle } from '@/hooks/usePageTitle'

/** Who made what. Open to everyone, including visitors who have not entered a nickname. */
export default function CreditsPage() {
  usePageTitle('크레딧')
  const navigate = useNavigate()

  return (
    <main className="relative h-full overflow-y-auto">
      <Starfield />
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-primary">크레딧</h1>
            <p className="text-sm text-foreground/75">별 보러 가자를 만드는 데 쓰인 것들</p>
          </div>
          {/* Back to wherever the visitor came from: the landing page or the world menu. */}
          <Button variant="secondary" size="lg" onClick={() => navigate(-1)}>
            <ArrowLeft /> 돌아가기
          </Button>
        </header>

        {CREDITS.map((group) => (
          <section key={group.title} className="rounded-2xl border bg-card/90 p-5 backdrop-blur">
            <h2 className="text-lg font-bold">{group.title}</h2>
            {group.about && <p className="mt-0.5 text-xs text-muted-foreground">{group.about}</p>}
            <ul className="mt-3 grid gap-3">
              {group.items.map((item) => (
                <li key={item.name} className="text-sm leading-relaxed">
                  {item.url ? (
                    <a
                      className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:text-primary"
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {item.name}
                      <ExternalLink aria-hidden className="size-3.5" />
                    </a>
                  ) : (
                    <span className="font-semibold">{item.name}</span>
                  )}
                  <p className="text-muted-foreground">{[item.by, item.license, item.note].filter(Boolean).join(' · ')}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="pb-8 text-xs leading-relaxed text-muted-foreground">
          이 밖의 건물과 소품, 마을과 달의 땅은 이 프로젝트에서 코드로 직접 만들었습니다. 플레이어 캐릭터와 마을 주민 다섯, 달토끼, 배경음, 달 하늘의 지구도 마찬가지입니다. 2022년 원작에
          쓰였던 모델 가운데 출처를 찾지 못했거나 그대로 쓰기 어려운 것은 모두 교체했습니다. NASA와 ESA의 자료를 썼다고 해서 두 기관이 이 프로젝트를 보증하거나
          후원하는 것은 아닙니다.
        </p>
      </div>
    </main>
  )
}
