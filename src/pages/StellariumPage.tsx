import { ExternalLink, Lightbulb } from 'lucide-react'
import { useState } from 'react'
import { PlaceHeader } from '@/components/PlaceHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { usePageTitle } from '@/hooks/usePageTitle'

// stellarium-web.org now forwards here (checked 2026-12-04); embedding is still allowed.
const STELLARIUM_URL = 'https://stellarium.com/sky/'

// The tips of the 2022 guide, without its screenshots.
const TIPS: readonly { title: string; body: string }[] = [
  { title: '지역 고르기', body: '왼쪽 아래 버튼을 눌러 별을 보고 싶은 지역을 선택할 수 있어요.' },
  { title: '별자리와 안내선', body: '아래쪽 버튼들로 별자리 그림, 이름, 격자 같은 안내를 켜고 끌 수 있어요.' },
  { title: '별 정보 보기', body: '하늘의 별을 클릭하면 그 별의 정보를 볼 수 있어요.' },
  { title: '확대해서 보기', body: '휠을 굴리거나 두 손가락으로 벌리면 별을 확대해서 볼 수 있어요.' },
  { title: '시간 바꾸기', body: '오른쪽 아래 시계로 시간을 바꿀 수 있어요. 별을 보려면 아무래도 밤이 좋겠죠?' },
]

/** The Stellarium Web planetarium, embedded as it was in 2022. It is a third-party service. */
export default function StellariumPage() {
  usePageTitle('Stellarium')
  const [tipsOpen, setTipsOpen] = useState(false)

  return (
    <main className="flex h-full flex-col">
      <div className="border-b bg-card px-4 py-3">
        <PlaceHeader title="Stellarium" subtitle="원하는 곳, 원하는 시간의 밤하늘" backTo="/observatory" backLabel="천문대로 돌아가기">
          <Button variant="outline" size="lg" onClick={() => setTipsOpen(true)}>
            {/* Icons only on narrow phones, where three labelled buttons do not fit on one line. */}
            <Lightbulb /> <span className="max-sm:sr-only">사용법</span>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <a href={STELLARIUM_URL} target="_blank" rel="noreferrer">
              <ExternalLink /> <span className="max-sm:sr-only">새 창에서 열기</span>
            </a>
          </Button>
        </PlaceHeader>
      </div>
      {/* Its page does not say that it is dark. Without scheme-light, browsers lay white under it until it has loaded. */}
      <iframe
        src={STELLARIUM_URL}
        title="Stellarium Web"
        className="w-full flex-1 border-0 bg-black scheme-light"
        allow="geolocation; fullscreen"
        referrerPolicy="no-referrer"
      />
      <p className="bg-card px-4 py-1.5 text-center text-xs text-muted-foreground">
        Stellarium Web(stellarium.com/sky)은 외부 서비스예요. 위치를 물으면 내 위치의 하늘을 보여 주려는 것이고, 허락하지 않아도 지역을
        직접 고를 수 있어요. 화면이 보이지 않으면 새 창에서 열어 주세요.
      </p>

      <Dialog open={tipsOpen} onOpenChange={setTipsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">Stellarium 사용법</DialogTitle>
            <DialogDescription>기본적인 사용법을 알려드릴게요!</DialogDescription>
          </DialogHeader>
          <ul className="grid gap-3 text-sm">
            {TIPS.map((tip) => (
              <li key={tip.title}>
                <p className="font-semibold">{tip.title}</p>
                <p className="text-muted-foreground">{tip.body}</p>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </main>
  )
}
