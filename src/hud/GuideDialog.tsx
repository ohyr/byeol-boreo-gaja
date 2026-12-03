import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useCoarsePointer } from '@/hooks/useCoarsePointer'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/store/session'
import { useUiStore } from '@/store/ui'

type GuideKeys = readonly { keys: readonly string[]; label: string }[]

interface GuidePage {
  title: string
  body: string
  keys?: GuideKeys
  /** What the page says instead on a touch screen, where there are no keys, wheel or clicks. */
  touch?: { body: string; keys?: GuideKeys }
}

const PAGES: readonly GuidePage[] = [
  {
    title: '이동하기',
    body: 'W A S D 또는 방향키로 월드를 걸어 다닐 수 있어요. 건물과 주민은 통과할 수 없고, 연석과 계단은 그냥 걸어 올라가면 돼요.',
    keys: [
      { keys: ['W', 'A', 'S', 'D'], label: '이동' },
      { keys: ['Shift'], label: '달리기' },
      { keys: ['Space'], label: '점프' },
    ],
    touch: {
      body: '왼쪽 아래 조이스틱으로 월드를 걸어 다닐 수 있어요. 끝까지 밀면 달리고, 오른쪽 아래 화살표 버튼을 누르면 점프해요. 건물과 주민은 통과할 수 없고, 연석과 계단은 그냥 걸어 올라가면 돼요.',
      keys: [
        { keys: ['조이스틱'], label: '이동 · 달리기' },
        { keys: ['↑'], label: '점프' },
      ],
    },
  },
  {
    title: '둘러보기',
    body: '화면을 드래그하면 시점이 돌아가고, 휠을 굴리면 가까이 또는 멀리서 볼 수 있어요. 캐릭터는 보고 있는 방향을 기준으로 움직여요.',
    keys: [
      { keys: ['드래그'], label: '시점 회전' },
      { keys: ['휠'], label: '확대 · 축소' },
    ],
    touch: {
      body: '화면을 손가락으로 끌면 시점이 돌아가고, 두 손가락을 벌리거나 오므리면 가까이 또는 멀리서 볼 수 있어요. 캐릭터는 보고 있는 방향을 기준으로 움직여요.',
      keys: [
        { keys: ['끌기'], label: '시점 회전' },
        { keys: ['두 손가락'], label: '확대 · 축소' },
      ],
    },
  },
  {
    title: '주민에게 말 걸기',
    body: '머리 위에 느낌표가 떠 있는 주민을 클릭하거나, 가까이 가서 E 키를 누르면 그 장소를 소개해 줘요.',
    keys: [{ keys: ['E'], label: '말 걸기' }],
    touch: {
      body: '머리 위에 느낌표가 떠 있는 주민을 탭하거나, 가까이 가서 화면 아래에 뜨는 버튼을 누르면 그 장소를 소개해 줘요.',
      keys: [{ keys: ['탭'], label: '말 걸기' }],
    },
  },
  {
    title: '가 볼 곳',
    body: '천문대에서는 별과 오로라를, 박물관에서는 인공위성과 우주 사진을, 도서관에서는 우주 이야기를 만날 수 있어요. 운세 집에서는 오늘의 별자리 운세를 봐요. 우주선을 타면 달에 가서 달토끼의 퀴즈를 풀고 깃발을 꽂을 수 있어요.',
  },
  {
    title: '별 보러 가자!',
    body: '오른쪽 아래 메뉴에서 언제든지 이 가이드를 다시 보거나, 소리를 조절하거나, 캐릭터를 바꾸거나, 나갈 수 있어요.',
  },
]

function GuideBody({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const coarse = useCoarsePointer()
  const page = PAGES[index] ?? PAGES[0]
  const last = index === PAGES.length - 1
  if (!page) return null
  const { body, keys } = (coarse && page.touch) || page

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-xl">{page.title}</DialogTitle>
        <DialogDescription className="min-h-24 text-base leading-relaxed text-foreground">{body}</DialogDescription>
      </DialogHeader>
      {keys && (
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {keys.map((entry) => (
            <li key={entry.label} className="flex items-center gap-2">
              <span className="flex gap-1">
                {entry.keys.map((key) => (
                  <kbd key={key} className="rounded-md border bg-secondary px-2 py-0.5 font-sans text-xs font-semibold">
                    {key}
                  </kbd>
                ))}
              </span>
              <span className="text-muted-foreground">{entry.label}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-center gap-1.5" aria-hidden>
        {PAGES.map((entry, position) => (
          <span key={entry.title} className={cn('size-1.5 rounded-full', position === index ? 'bg-primary' : 'bg-secondary')} />
        ))}
      </div>
      <DialogFooter className="sm:justify-between">
        <Button variant="outline" size="lg" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          이전
        </Button>
        {last ? (
          <Button size="lg" onClick={onClose}>
            시작하기
          </Button>
        ) : (
          <Button size="lg" onClick={() => setIndex(index + 1)}>
            다음
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}

/** How to play. Opens by itself on the first visit and from the menu afterwards. */
export function GuideDialog() {
  const sceneReady = useUiStore((state) => state.sceneReady)
  const open = useUiStore((state) => state.guideOpen)
  const setGuideOpen = useUiStore((state) => state.setGuideOpen)

  useEffect(() => {
    if (sceneReady && !useSessionStore.getState().guideSeen) setGuideOpen(true)
  }, [sceneReady, setGuideOpen])

  const close = () => {
    useSessionStore.getState().markGuideSeen()
    setGuideOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      {open && <GuideBody onClose={close} />}
    </Dialog>
  )
}
