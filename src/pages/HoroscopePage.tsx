import { Star } from 'lucide-react'
import { useState } from 'react'
import { PlaceHeader } from '@/components/PlaceHeader'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatRange, ZODIAC, type ZodiacSign } from '@/data/zodiac'
import { DAYS_IN_MONTH, dateKeyOf, formatDateKey, readingFor, signForBirthday } from '@/lib/horoscope'
import { cn } from '@/lib/utils'
import { usePageTitle } from '@/hooks/usePageTitle'

const SELECT_CLASS =
  'h-9 rounded-lg border border-input bg-input/30 px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

function Stars({ count }: { count: number }) {
  return (
    <p className="flex justify-center gap-1" role="img" aria-label={`별 다섯 개 중 ${count}개`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star key={index} className={cn('size-5', index < count ? 'fill-primary text-primary' : 'text-muted-foreground/40')} />
      ))}
    </p>
  )
}

function ReadingBody({ sign, dateKey, onClose }: { sign: ZodiacSign; dateKey: string; onClose: () => void }) {
  const reading = readingFor(sign.id, dateKey)

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader className="items-center text-center">
        <p className="text-xs text-muted-foreground">{formatDateKey(dateKey)}</p>
        <DialogTitle className="text-xl">{sign.name} 운세</DialogTitle>
        <p aria-hidden className="py-1 text-6xl leading-none text-primary">
          {sign.symbol}
        </p>
        <Stars count={reading.stars} />
        <DialogDescription className="pt-2 text-base leading-relaxed text-foreground">{reading.overall}</DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-secondary/60 p-4 text-sm">
        <dt className="text-muted-foreground">오늘의 한마디</dt>
        <dd>{reading.advice}</dd>
        <dt className="text-muted-foreground">행운의 천체</dt>
        <dd>{reading.luckyObject}</dd>
        <dt className="text-muted-foreground">행운의 색</dt>
        <dd>{reading.luckyColor}</dd>
        <dt className="text-muted-foreground">행운의 숫자</dt>
        <dd>{reading.luckyNumber}</dd>
        <dt className="text-muted-foreground">가장 밝은 별</dt>
        <dd>{sign.brightestStar}</dd>
      </dl>
      <p className="text-center text-xs text-muted-foreground">재미로 보는 운세예요. 자정이 지나면 새 운세로 바뀌어요.</p>
      <DialogFooter className="sm:justify-center">
        <Button size="lg" className="px-8" onClick={onClose}>
          닫기
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** Twelve signs, one reading a day for each. */
export default function HoroscopePage() {
  usePageTitle('별자리 운세')
  const [month, setMonth] = useState(1)
  const [day, setDay] = useState(1)
  // The reading on screen: which sign, and the day it was opened on.
  const [open, setOpen] = useState<{ sign: ZodiacSign; dateKey: string } | null>(null)
  const mine = signForBirthday(month, day)
  const days = DAYS_IN_MONTH[month - 1] ?? 31

  const show = (sign: ZodiacSign) => setOpen({ sign, dateKey: dateKeyOf(new Date()) })

  return (
    <main className="relative h-full overflow-y-auto">
      <Starfield />
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-6 page-safe">
        <PlaceHeader title="별자리 운세" subtitle="생일에 맞는 별자리를 골라 오늘의 운세를 확인해 보세요" />

        <section className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card/90 p-4 backdrop-blur" aria-label="내 별자리 찾기">
          <span className="text-sm font-semibold">내 생일은</span>
          <label className="flex items-center gap-1.5 text-sm">
            <select
              className={SELECT_CLASS}
              value={month}
              aria-label="태어난 달"
              onChange={(event) => {
                const next = Number(event.target.value)
                setMonth(next)
                setDay(Math.min(day, DAYS_IN_MONTH[next - 1] ?? 31))
              }}
            >
              {DAYS_IN_MONTH.map((_, index) => (
                <option key={index} value={index + 1}>
                  {index + 1}
                </option>
              ))}
            </select>
            월
          </label>
          <label className="flex items-center gap-1.5 text-sm">
            <select className={SELECT_CLASS} value={day} aria-label="태어난 날" onChange={(event) => setDay(Number(event.target.value))}>
              {Array.from({ length: days }, (_, index) => (
                <option key={index} value={index + 1}>
                  {index + 1}
                </option>
              ))}
            </select>
            일
          </label>
          {mine && (
            <>
              <span className="text-sm text-muted-foreground" aria-live="polite">
                → <strong className="font-semibold text-foreground">{mine.name}</strong>
              </span>
              <Button className="ml-auto" size="lg" onClick={() => show(mine)}>
                내 운세 보기
              </Button>
            </>
          )}
        </section>

        <ul className="grid grid-cols-2 gap-4 pb-8 sm:grid-cols-3 lg:grid-cols-4">
          {ZODIAC.map((sign) => (
            <li
              key={sign.id}
              className={cn(
                'flex flex-col items-center gap-2 rounded-2xl border bg-card/90 p-5 text-center backdrop-blur transition-colors',
                mine?.id === sign.id && 'border-primary/70 bg-accent',
              )}
            >
              <p aria-hidden className="text-6xl leading-none text-primary">
                {sign.symbol}
              </p>
              <h2 className="text-lg font-bold">{sign.name}</h2>
              <p className="text-xs text-muted-foreground">{formatRange(sign)}</p>
              <Button variant="secondary" size="lg" className="mt-1" onClick={() => show(sign)} aria-label={`${sign.name} 운세 보기`}>
                운세 보기
              </Button>
            </li>
          ))}
        </ul>
      </div>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        {open && <ReadingBody sign={open.sign} dateKey={open.dateKey} onClose={() => setOpen(null)} />}
      </Dialog>
    </main>
  )
}
