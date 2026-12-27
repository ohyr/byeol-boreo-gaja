import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { canContinue } from '@/lib/entry'
import { isValidNickname, NICKNAME_MAX_LENGTH, randomNickname } from '@/lib/nickname'
import { useSessionStore } from '@/store/session'
import { useCoarsePointer } from '@/hooks/useCoarsePointer'
import { usePageTitle } from '@/hooks/usePageTitle'

const ORIGINAL_REPOSITORY = 'https://github.com/ohyr/byeolboleogaja'

function NicknameForm({ initial, onSubmit, onCancel }: { initial: string; onSubmit: (nickname: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(initial)
  const valid = isValidNickname(value)
  const coarse = useCoarsePointer()

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid) onSubmit(value)
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-xl">닉네임 입력하기</DialogTitle>
        <DialogDescription>멋진 닉네임으로 입장해주세요!</DialogDescription>
      </DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="nickname">닉네임</Label>
        <Input
          id="nickname"
          // On a phone the keyboard would come up at once and hide the buttons, though most people keep the suggestion.
          autoFocus={!coarse}
          autoComplete="off"
          enterKeyHint="go"
          value={value}
          maxLength={NICKNAME_MAX_LENGTH}
          aria-invalid={!valid}
          aria-describedby="nickname-help"
          onChange={(event) => setValue(event.target.value)}
          onFocus={(event) => event.target.select()}
        />
        <p id="nickname-help" className="text-xs text-muted-foreground">
          {valid ? `최대 ${NICKNAME_MAX_LENGTH}자까지 쓸 수 있어요.` : '닉네임을 한 글자 이상 입력해주세요.'}
        </p>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>
          돌아가기
        </Button>
        <Button type="submit" size="lg" disabled={!valid}>
          입장하기
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Front door: the logo, one button, and a nickname before going in. */
export default function LandingPage() {
  usePageTitle(null)
  const navigate = useNavigate()
  const nickname = useSessionStore((session) => session.nickname)
  const scarf = useSessionStore((session) => session.scarf)
  const enter = useSessionStore((session) => session.enter)
  // The suggested nickname; the dialog is open while there is one.
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const returning = canContinue({ nickname, scarf })
  const coarse = useCoarsePointer()

  return (
    <main className="relative flex h-full flex-col overflow-hidden bg-[radial-gradient(ellipse_at_50%_120%,oklch(0.3_0.09_275),transparent_60%)]">
      <Starfield />
      {/* The padding on top makes up for the footer, so this sits in the middle of the screen. On a short one the
          logo gives way, never the button: it shrinks, and with a phone held sideways it is gone. */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-7 px-6 pt-17 pb-3 text-center low:pt-2">
        <img
          src="/images/logo.webp"
          alt=""
          width={480}
          height={470}
          className="min-h-0 w-52 object-contain drop-shadow-[0_0_40px_oklch(0.6_0.15_275/0.5)] sm:w-60 low:hidden"
        />
        <div>
          <h1 className="text-5xl font-extrabold tracking-tight text-primary sm:text-6xl">별 보러 가자</h1>
          <p className="mt-3 text-base text-foreground/80">걸어 다니며 즐기는 천문 체험 월드</p>
        </div>
        <div className="flex flex-col items-center gap-2">
          {returning ? (
            <>
              <Button className="h-12 px-8 text-base font-bold" onClick={() => navigate('/world')}>
                {nickname} 님으로 이어서 하기
              </Button>
              <Button variant="ghost" onClick={() => setSuggestion(randomNickname())}>
                새 닉네임으로 시작하기
              </Button>
            </>
          ) : (
            <Button className="h-12 px-10 text-base font-bold" onClick={() => setSuggestion(randomNickname())}>
              별 보러 가기
            </Button>
          )}
        </div>
      </div>
      <footer className="relative z-10 px-4 pb-4 text-center text-xs leading-relaxed text-foreground/60">
        <p>
          원작 © 2022 별보러가자 팀 ·{' '}
          <a className="underline underline-offset-2 hover:text-foreground" href={ORIGINAL_REPOSITORY} target="_blank" rel="noreferrer">
            원본 저장소
          </a>
        </p>
        <p>
          2026 리뉴얼 · 오용록 ·{' '}
          <Link className="underline underline-offset-2 hover:text-foreground" to="/credits">
            크레딧
          </Link>
        </p>
      </footer>

      <Dialog open={suggestion !== null} onOpenChange={(open) => !open && setSuggestion(null)}>
        <DialogContent
          className="sm:max-w-sm"
          onOpenAutoFocus={(event) => {
            // The dialog would otherwise focus the text box itself; on a phone, hold the dialog instead.
            if (!coarse) return
            event.preventDefault()
            if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
          }}
        >
          {suggestion !== null && (
            <NicknameForm
              key={suggestion}
              initial={suggestion}
              onCancel={() => setSuggestion(null)}
              onSubmit={(value) => {
                enter(value)
                navigate('/character')
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </main>
  )
}
