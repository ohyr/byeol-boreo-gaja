import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { drawQuiz, type QuizQuestion } from '@/data/quiz'
import { FLAG_MESSAGE_MAX_LENGTH, formatPlantedAt, isValidMessage, PlantError, type FlagRepository } from '@/lib/flags'
import { cn } from '@/lib/utils'
import { FLAG_VIEW_PITCH, flagSlot } from '@/scenes/moon/layout'
import { aimCamera } from '@/scenes/shared/camera-aim'
import { useMoonStore, type MoonTarget } from '@/store/moon'
import { useSessionStore } from '@/store/session'
import { KeyPrompt } from './KeyPrompt'
import { LoadingOverlay } from './LoadingOverlay'
import { MoveControls, TouchJump } from './TouchControls'

// The rabbit's welcome and the pilot's goodbye, as written in 2022.
const WELCOME = [
  '안녕? 나는 달토끼야! 달에 온 걸 환영해! 달은 지구로부터 평균 384,000km 떨어져 있고 태양계의 위성 중에서는 5번째로 크대. 달의 지름은 지구의 약 4분의 1인 3,476km야. 부피는 지구의 약 1/50 정도이고, 표면에서의 중력은 지구의 약 17%야.',
  '이곳에서는 너의 깃발을 꽂을 수도 있어! 물론 내가 내는 퀴즈를 모두 맞힌다면 말이야..',
  '자! 지금부터 내가 달과 우주에 대한 OX퀴즈를 내볼게! 한번 풀어볼래?',
] as const

const GOODBYE = ['안녕! 구경은 다 했어? 아직은 휑하지?', '다시 돌아갈 수 있게 내가 다 준비해놨어!', '그럼, 다시 돌아갈래?'] as const

interface PagesProps {
  speaker: string
  pages: readonly string[]
  lastLabel: string
  onLast: () => void
  /** Attribution owed for the speaker's 3D model. */
  credit?: string
}

function Pages({ speaker, pages, lastLabel, onLast, credit }: PagesProps) {
  const [index, setIndex] = useState(0)
  const last = index === pages.length - 1

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-xl">{speaker}</DialogTitle>
        <DialogDescription className="min-h-24 text-base leading-relaxed break-keep text-foreground">{pages[index]}</DialogDescription>
      </DialogHeader>
      <div className="flex justify-center gap-1.5" aria-hidden>
        {pages.map((page, position) => (
          <span key={page} className={cn('size-1.5 rounded-full', position === index ? 'bg-primary' : 'bg-secondary')} />
        ))}
      </div>
      {credit && <p className="text-xs text-muted-foreground">{credit}</p>}
      <DialogFooter className="sm:justify-between">
        <Button variant="outline" size="lg" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          이전
        </Button>
        <Button size="lg" onClick={last ? onLast : () => setIndex(index + 1)}>
          {last ? lastLabel : '다음'}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** What the rabbit says when a flag did not go up, by the reason. */
const REFUSALS = {
  busy: '깃발을 너무 많이 꽂았어! 조금 쉬었다가 다시 와줘!',
  invalid: '앗, 이 글귀는 깃발에 새길 수가 없대. 다른 글귀로 해볼래?',
  // Neither the server nor this browser could keep it.
  unavailable: '앗, 지금은 깃발을 꽂을 수가 없대. 조금 있다가 다시 와줘!',
} as const

type QuizPhase = 'ask' | 'reveal' | 'passed' | 'failed' | 'planted'

/** One round of the rabbit's quiz, and the flag at the end of it for a perfect score. */
function QuizRound({ questions, flags, onRetry, onClose }: { questions: readonly QuizQuestion[]; flags: FlagRepository; onRetry: () => void; onClose: () => void }) {
  const nickname = useSessionStore((session) => session.nickname)
  const setFlags = useMoonStore((state) => state.setFlags)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<QuizPhase>('ask')
  const [reply, setReply] = useState(false)
  const [score, setScore] = useState(0)
  const [message, setMessage] = useState(`${nickname} 다녀감!`)
  const [saving, setSaving] = useState(false)
  // Whether the flag went up for everyone, or only in this browser because the server was out of reach.
  const [plantedLocally, setPlantedLocally] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const question = questions[index]

  const answer = (value: boolean) => {
    setReply(value)
    if (question && value === question.answer) setScore(score + 1)
    setPhase('reveal')
  }

  const next = () => {
    if (index < questions.length - 1) {
      setIndex(index + 1)
      setPhase('ask')
    } else {
      setPhase(score === questions.length ? 'passed' : 'failed')
    }
  }

  const plant = async () => {
    if (!isValidMessage(message) || saving) return
    setSaving(true)
    setRefusal(null)
    try {
      const flag = await flags.plant(nickname, message)
      setPlantedLocally(flag.local === true)
      setFlags(await flags.list())
      setPhase('planted')
    } catch (error) {
      setRefusal(REFUSALS[error instanceof PlantError ? error.reason : 'unavailable'])
    } finally {
      setSaving(false)
    }
  }

  if (!question) return null

  if (phase === 'ask' || phase === 'reveal') {
    const right = reply === question.answer
    return (
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            달토끼의 OX 퀴즈
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
              {index + 1} / {questions.length}
            </span>
          </DialogTitle>
          {/* A phone held sideways has just enough height for the answer and the button under it, so there the spare room goes. */}
          <DialogDescription className="min-h-16 low:min-h-0 text-lg leading-relaxed font-semibold break-keep text-foreground">{question.question}</DialogDescription>
        </DialogHeader>
        {phase === 'ask' ? (
          <DialogFooter className="grid grid-cols-2 gap-3 sm:justify-normal">
            <Button className="h-16 text-3xl font-black" onClick={() => answer(true)} aria-label="맞다 (O)">
              O
            </Button>
            <Button variant="secondary" className="h-16 text-3xl font-black" onClick={() => answer(false)} aria-label="아니다 (X)">
              X
            </Button>
          </DialogFooter>
        ) : (
          <>
            <div className="rounded-xl bg-secondary/60 p-4 low:py-2" role="status">
              <p className={cn('text-lg font-extrabold', right ? 'text-primary' : 'text-destructive')}>{right ? '정답!' : '오답!'}</p>
              <p className="mt-1 text-base leading-relaxed break-keep">
                정답은 <strong>{question.answer ? 'O' : 'X'}</strong>. {question.explanation}
              </p>
            </div>
            <DialogFooter className="sm:justify-end">
              <Button size="lg" onClick={next}>
                {index < questions.length - 1 ? '다음 문제' : '결과 보기'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    )
  }

  if (phase === 'failed') {
    return (
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">달토끼</DialogTitle>
          <DialogDescription className="text-base leading-relaxed break-keep text-foreground">
            오.. {score}문제를 맞혔구나..!! 아쉽게도 {questions.length}문제를 모두 맞혀야만 깃발을 꽂아 주고 있어..!! 깃발을 막 꽂게 해주면 재미없잖아!! 그치?! 다시 한 번
            도전해줘!!
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-between">
          <Button variant="outline" size="lg" onClick={onClose}>
            다음에 할게
          </Button>
          <Button size="lg" onClick={onRetry}>
            다시 도전할래!
          </Button>
        </DialogFooter>
      </DialogContent>
    )
  }

  if (phase === 'planted') {
    return (
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">달토끼</DialogTitle>
          <DialogDescription className="text-base leading-relaxed break-keep text-foreground">
            오!! 정말 멋진 글귀인걸?! 내가 바로 정리해서 뒤에 꽂아 뒀어!! 맨 왼쪽, 화살표가 가리키는 깃발을 확인해 봐!
          </DialogDescription>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          {plantedLocally
            ? '지금은 서버에 꽂을 수 없어서 이 브라우저에만 저장했어요. 다른 사람에게는 보이지 않아요.'
            : '이제 달에 오는 사람 모두가 이 깃발을 볼 수 있어요.'}
        </p>
        <DialogFooter className="sm:justify-center">
          <Button
            size="lg"
            className="px-8"
            onClick={() => {
              // Swing round to the new flag: it stands far to the left, behind the rabbit, out of view.
              aimCamera({ ...flagSlot(0), pitch: FLAG_VIEW_PITCH })
              onClose()
            }}
          >
            보러 갈게!
          </Button>
        </DialogFooter>
      </DialogContent>
    )
  }

  const valid = isValidMessage(message)
  return (
    <DialogContent className="sm:max-w-lg">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          void plant()
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">달토끼</DialogTitle>
          <DialogDescription className="text-base leading-relaxed break-keep text-foreground">
            오!! {questions.length}문제를 다 맞히다니!! 너 정말 똑똑하구나!! 약속대로 깃발을 꽂게 해줄게!! 깃발에 새길 글귀를 적어줘!!
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="flag-message">깃발에 새길 글귀</Label>
          <Input
            id="flag-message"
            autoFocus
            autoComplete="off"
            enterKeyHint="done"
            value={message}
            maxLength={FLAG_MESSAGE_MAX_LENGTH}
            aria-invalid={!valid}
            onChange={(event) => setMessage(event.target.value)}
            onFocus={(event) => event.target.select()}
          />
          <p className="text-xs text-muted-foreground">{valid ? `최대 ${FLAG_MESSAGE_MAX_LENGTH}자` : '글귀를 한 글자 이상 적어줘!'}</p>
          {refusal && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {refusal}
            </p>
          )}
        </div>
        <DialogFooter className="sm:justify-between">
          <Button type="button" variant="outline" size="lg" onClick={onClose}>
            아냐 안 꽂을래!
          </Button>
          <Button type="submit" size="lg" disabled={!valid || saving}>
            이 글귀로 할래!
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

function FlagDialog() {
  const flagId = useMoonStore((state) => state.flagId)
  const flag = useMoonStore((state) => state.flags.find((entry) => entry.id === flagId) ?? null)
  const close = useMoonStore((state) => state.closeFlag)

  return (
    <Dialog open={flag !== null} onOpenChange={(open) => !open && close()}>
      {flag && (
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">{flag.nickname} 의 깃발</DialogTitle>
            <DialogDescription>
              {formatPlantedAt(flag.plantedAt)}
              {flag.local && ' · 이 브라우저에서만 보여요'}
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-xl bg-secondary/60 p-5 text-center text-lg leading-relaxed font-semibold break-keep wrap-anywhere">{flag.message}</p>
          <DialogFooter className="sm:justify-center">
            <Button size="lg" className="px-8" onClick={close}>
              멋진 글귀구만!
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

function promptFor(target: MoonTarget, nicknameOf: (id: string) => string): string {
  if (target === 'rabbit') return '달토끼에게 말 걸기'
  if (target === 'pilot') return '이빙빙에게 말 걸기 · 지구로 돌아가기'
  return `${nicknameOf(target.slice('flag:'.length))} 의 깃발 읽기`
}

/** Everything drawn on top of the moon. */
export function MoonHud({ flags }: { flags: FlagRepository }) {
  const navigate = useNavigate()
  const near = useMoonStore((state) => state.near)
  const dialog = useMoonStore((state) => state.dialog)
  const busy = useMoonStore((state) => state.dialog !== null || state.flagId !== null)
  const planted = useMoonStore((state) => state.flags)
  const activate = useMoonStore((state) => state.activate)
  const setDialog = useMoonStore((state) => state.setDialog)
  const setFlags = useMoonStore((state) => state.setFlags)
  // A fresh set of questions for every round; null while no quiz is open.
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null)

  useEffect(() => {
    let cancelled = false
    void flags.list().then((list) => {
      if (!cancelled) setFlags(list)
    })
    return () => {
      cancelled = true
      useMoonStore.getState().reset()
    }
  }, [flags, setFlags])

  const startQuiz = () => {
    setQuestions(drawQuiz())
    setDialog('quiz')
  }
  const closeDialog = () => setDialog(null)
  const nicknameOf = (id: string) => planted.find((flag) => flag.id === id)?.nickname ?? '누군가'

  return (
    <>
      <div className="hud-safe pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xl font-extrabold tracking-tight text-primary drop-shadow">달</p>
            <p className="text-xs text-foreground/80 drop-shadow">달토끼의 퀴즈를 모두 맞히면 깃발을 꽂을 수 있어요. 여기서는 높이 뛸 수 있어요!</p>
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
              {near && promptFor(near, nicknameOf)}
            </KeyPrompt>
          </div>
          <TouchJump />
        </footer>
      </div>

      <Dialog open={dialog === 'welcome'} onOpenChange={(open) => !open && closeDialog()}>
        {dialog === 'welcome' && (
          <Pages speaker="달토끼" pages={WELCOME} lastLabel="퀴즈 풀래!" onLast={startQuiz} />
        )}
      </Dialog>
      <Dialog open={dialog === 'quiz'} onOpenChange={(open) => !open && closeDialog()}>
        {dialog === 'quiz' && questions && (
          // Keyed by the questions so "try again" starts a clean round.
          <QuizRound key={questions.map((question) => question.id).join()} questions={questions} flags={flags} onRetry={startQuiz} onClose={closeDialog} />
        )}
      </Dialog>
      <Dialog open={dialog === 'home'} onOpenChange={(open) => !open && closeDialog()}>
        {dialog === 'home' && <Pages speaker="이빙빙" pages={GOODBYE} lastLabel="돌아갈래!" onLast={() => navigate('/world')} />}
      </Dialog>
      <FlagDialog />
      <LoadingOverlay />
    </>
  )
}
