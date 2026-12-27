import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PICTURE_BY_ID } from '@/data/gallery'
import { TELESCOPE_BY_ID, type TelescopeId } from '@/data/telescopes'
import { useMuseumStore, type MuseumTarget } from '@/store/museum'
import { KeyPrompt } from './KeyPrompt'
import { LoadingOverlay } from './LoadingOverlay'
import { MoveControls, TouchJump } from './TouchControls'

export type MuseumFloor = 'hall' | 'gallery'

const FLOORS: Record<MuseumFloor, { name: string; hint: string; other: MuseumFloor; route: string; question: string }> = {
  hall: {
    name: '1층 우주 망원경관',
    hint: '망원경이나 이름표를 클릭하면 설명을 볼 수 있어요',
    other: 'gallery',
    route: '/museum',
    question: '1층 우주 망원경관 입니다. 입장하시겠습니까?',
  },
  gallery: {
    name: '2층 이미지 전시관',
    hint: '사진을 클릭하면 크게 볼 수 있어요',
    other: 'hall',
    route: '/museum/gallery',
    question: '2층 이미지 전시관 입니다. 입장하시겠습니까?',
  },
}

function promptFor(target: MuseumTarget): string {
  if (target === 'exit') return '월드로 나가기'
  if (target === 'elevator') return '엘리베이터 타기'
  if (target.startsWith('telescope:')) return `${TELESCOPE_BY_ID[target.slice('telescope:'.length) as TelescopeId].name} 살펴보기`
  return `${PICTURE_BY_ID.get(target.slice('picture:'.length))?.title ?? '사진'} 감상하기`
}

function ExhibitDialog() {
  const id = useMuseumStore((state) => state.exhibit)
  const close = useMuseumStore((state) => state.closeDialogs)
  const telescope = id ? TELESCOPE_BY_ID[id] : null

  return (
    <Dialog open={telescope !== null} onOpenChange={(open) => !open && close()}>
      {telescope && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl">{telescope.name}</DialogTitle>
            <DialogDescription>{telescope.englishName}</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-secondary/60 p-4 text-sm">
            <dt className="text-muted-foreground">발사</dt>
            <dd>{telescope.launched}</dd>
            <dt className="text-muted-foreground">관측하는 빛</dt>
            <dd>{telescope.light}</dd>
          </dl>
          <div className="grid gap-3 text-base leading-relaxed break-keep">
            {telescope.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          {telescope.modelCredit && <p className="text-xs text-muted-foreground">{telescope.modelCredit}</p>}
          <DialogFooter className="sm:justify-center">
            <Button size="lg" className="px-8" onClick={close}>
              닫기
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

function PictureDialog() {
  const navigate = useNavigate()
  const id = useMuseumStore((state) => state.picture)
  const close = useMuseumStore((state) => state.closeDialogs)
  const picture = id ? (PICTURE_BY_ID.get(id) ?? null) : null

  return (
    <Dialog open={picture !== null} onOpenChange={(open) => !open && close()}>
      {picture && (
        // A column, so that on a low screen the picture gives way first, then what is above the buttons scrolls.
        <DialogContent className="flex flex-col sm:max-w-2xl">
          <img src={picture.src} alt={`${picture.title} 사진`} className="max-h-[52vh] min-h-48 w-full rounded-lg bg-black object-contain" />
          <DialogHeader>
            <DialogTitle className="text-2xl">{picture.title}</DialogTitle>
            <DialogDescription>
              {picture.subtitle} · {picture.kind}
            </DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-secondary/60 p-4 text-sm">
            <dt className="text-muted-foreground">별자리</dt>
            <dd>{picture.constellation}</dd>
            <dt className="text-muted-foreground">거리</dt>
            <dd>{picture.distance}</dd>
          </dl>
          <p className="text-base leading-relaxed break-keep">{picture.note}</p>
          {picture.credit && <p className="text-xs text-muted-foreground">{picture.credit}</p>}
          {/* Stays in view while the rest scrolls on a small phone: for one picture this is the only way into the space
              behind it. The colour is the usual one of a dialog's foot, but nothing shows through. */}
          <DialogFooter className="sticky -bottom-4 bg-[color-mix(in_oklab,var(--muted)_50%,var(--popover))] sm:justify-center">
            <Button variant={picture.portal ? 'outline' : 'default'} size="lg" className="px-8" onClick={close}>
              닫기
            </Button>
            {picture.portal && (
              <Button
                size="lg"
                className="px-6"
                onClick={() => {
                  const route = picture.portal?.route
                  close()
                  if (route) navigate(route)
                }}
              >
                {picture.portal.label}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

function ElevatorDialog({ floor }: { floor: MuseumFloor }) {
  const navigate = useNavigate()
  const open = useMuseumStore((state) => state.elevatorOpen)
  const close = useMuseumStore((state) => state.closeDialogs)
  const destination = FLOORS[FLOORS[floor].other]

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl">엘리베이터</DialogTitle>
          <DialogDescription className="text-base text-foreground">{destination.question}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={close}>
            취소
          </Button>
          <Button
            size="lg"
            onClick={() => {
              close()
              navigate(destination.route, { state: { from: 'elevator' } })
            }}
          >
            이동하기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Everything drawn on top of a museum floor. */
export function MuseumHud({ floor }: { floor: MuseumFloor }) {
  const navigate = useNavigate()
  const near = useMuseumStore((state) => state.near)
  const busy = useMuseumStore((state) => state.exhibit !== null || state.picture !== null || state.elevatorOpen)
  const leaving = useMuseumStore((state) => state.leaving)
  const activate = useMuseumStore((state) => state.activate)

  // The door is used inside the 3D scene; leaving the page happens out here, where the router is.
  useEffect(() => {
    if (leaving) navigate('/world')
  }, [leaving, navigate])

  useEffect(() => () => useMuseumStore.getState().reset(), [])

  return (
    <>
      <div className="hud-safe pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xl font-extrabold tracking-tight text-primary drop-shadow">인공위성 박물관</p>
            <p className="text-xs text-foreground/80 drop-shadow">
              {FLOORS[floor].name} · {FLOORS[floor].hint}
            </p>
          </div>
          <Button variant="secondary" size="lg" className="pointer-events-auto" asChild>
            <Link to="/world">
              <ArrowLeft /> 월드로 돌아가기
            </Link>
          </Button>
        </header>
        <footer className="flex items-end justify-between gap-4">
          <MoveControls />
          {/* On a narrow phone it stands in the row above the stick and the jump button, or it would lie over both. */}
          <div className="absolute inset-x-0 bottom-6 flex justify-center max-[35rem]:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+8.5rem)]">
            <KeyPrompt active={near !== null && !busy} onActivate={() => near && activate(near)}>
              {near && promptFor(near)}
            </KeyPrompt>
          </div>
          <TouchJump />
        </footer>
      </div>
      <ExhibitDialog />
      <PictureDialog />
      <ElevatorDialog floor={floor} />
      <LoadingOverlay />
    </>
  )
}
