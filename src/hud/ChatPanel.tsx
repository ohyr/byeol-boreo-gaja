import { ChevronDown, MessageCircle, Send, Smile } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject, type SyntheticEvent } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCoarsePointer } from '@/hooks/useCoarsePointer'
import { CHAT_MAX_LENGTH } from '@/realtime/protocol'
import { sendChat } from '@/realtime/room'
import { useRoomStore, type ChatEntry } from '@/realtime/store'
import { isTyping } from '@/scenes/shared/controls'
import { cn } from '@/lib/utils'
import { isPaused, useUiStore } from '@/store/ui'

/** Lines still on screen while the chat is folded away: enough to follow a conversation. */
const FOLDED_LINES = 4
/** Older folded lines fade, so the newest stands out; one class per line, oldest first. */
const FOLDED_FADE = ['opacity-45', 'opacity-60', 'opacity-80', 'opacity-100'] as const

/**
 * Ready-made lines for touch screens, where typing is a chore and the keyboard covers half the
 * world. They are ordinary chat lines, so each also shows over the sender's head; "여기예요!" is
 * how to point someone to where you stand.
 */
const QUICK_PHRASES = ['안녕하세요!', '여기예요!', '따라오세요!', '같이 가요!', '와, 예쁘다!', '고마워요!', 'ㅋㅋㅋ', '잘 가요!'] as const

/** Short enough for the box on a phone; the chip at the top (PresenceChip) says why the visitor is alone. */
const PLACEHOLDER = {
  idle: '월드에 들어오는 중…',
  connecting: '연결하는 중…',
  online: '메시지 입력 (Enter)',
  offline: '다시 연결하는 중…',
  full: '채팅을 쓸 수 없어요',
  crowded: '채팅을 쓸 수 없어요',
} as const

/**
 * Tapping these must not take the focus from the message box, or the phone keyboard drops (and the
 * chat folds before the tap lands). iOS moves the focus on the mousedown it fakes after a touch, so
 * both that and pointerdown are stopped; the click still comes.
 */
const keepFocus = { onPointerDown: (event: SyntheticEvent) => event.preventDefault(), onMouseDown: (event: SyntheticEvent) => event.preventDefault() }

function Line({ entry, mine }: { entry: ChatEntry; mine: boolean }) {
  if (entry.kind === 'notice') return <p className="text-xs text-muted-foreground">{entry.text}</p>
  return (
    <p className="leading-snug break-words">
      <span className={mine ? 'font-semibold text-primary' : 'font-semibold text-sky-300'}>{entry.nickname}</span>
      <span className="text-muted-foreground"> · </span>
      {entry.text}
    </p>
  )
}

function useChat() {
  const status = useRoomStore((state) => state.status)
  const entries = useRoomStore((state) => state.entries)
  const unread = useRoomStore((state) => state.unread)
  const selfId = useRoomStore((state) => state.selfId)
  const markRead = useRoomStore((state) => state.markRead)
  const mine = (entry: ChatEntry) => entry.id !== undefined && entry.id === selfId
  return { status, entries, unread, markRead, mine }
}

/**
 * The last few lines, faint and see-through, while the chat is folded away. Touches pass to the scene.
 * With a phone held sideways there is height for two, one row each.
 */
function RecentLines({ entries, mine }: { entries: ChatEntry[]; mine: (entry: ChatEntry) => boolean }) {
  const recent = entries.slice(-FOLDED_LINES)
  if (recent.length === 0) return null
  return (
    <div aria-hidden className="pointer-events-none flex max-w-full flex-col gap-0.5 rounded-lg bg-card/60 px-2.5 py-1.5 text-xs shadow backdrop-blur-sm">
      {recent.map((entry, index) => (
        <div
          key={entry.key}
          className={cn('line-clamp-2 break-words low:line-clamp-1 low:nth-last-[n+3]:hidden', FOLDED_FADE[FOLDED_LINES - recent.length + index], index === recent.length - 1 && 'animate-in fade-in slide-in-from-bottom-1 duration-300')}
        >
          <Line entry={entry} mine={mine(entry)} />
        </div>
      ))}
    </div>
  )
}

function ChatButton({ unread, onClick }: { unread: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={unread > 0 ? `채팅 열기, 새 메시지 ${unread}개` : '채팅 열기'}
      className="pointer-events-auto flex items-center gap-1.5 rounded-full border bg-card/80 px-3 py-2 text-xs font-medium shadow-lg backdrop-blur outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <MessageCircle className="size-4" aria-hidden />
      채팅
      {unread > 0 && (
        <span className="rounded-full bg-primary px-1.5 text-[0.7rem] font-bold text-primary-foreground" aria-hidden>
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  )
}

interface ChatFormProps {
  input: RefObject<HTMLInputElement | null>
  /** Kept by the parent, so a half-written line survives the chat folding up. */
  draft: string
  setDraft: (draft: string) => void
  /** Keeps a phone keyboard up between lines. */
  holdFocus: boolean
  children?: ReactNode
}

/** The message box and its send button. */
function ChatForm({ input, draft, setDraft, holdFocus, children }: ChatFormProps) {
  const status = useRoomStore((state) => state.status)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim() === '') {
      input.current?.blur()
      return
    }
    if (!sendChat(draft)) return
    setDraft('')
    // With a keyboard, hand the keys back to walking; on a phone, keep the keyboard up for the next line.
    if (!holdFocus) input.current?.blur()
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-1.5">
      <Input
        ref={input}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.currentTarget.blur()
        }}
        maxLength={CHAT_MAX_LENGTH}
        disabled={status !== 'online'}
        placeholder={status === 'online' && holdFocus ? '메시지 입력' : PLACEHOLDER[status]}
        aria-label="채팅 메시지"
        autoComplete="off"
        enterKeyHint="send"
        className="select-text"
      />
      <Button type="submit" size="icon" aria-label="보내기" disabled={status !== 'online' || draft.trim() === ''} {...(holdFocus ? keepFocus : {})}>
        <Send />
      </Button>
      {children}
    </form>
  )
}

/**
 * With a keyboard: open by default, Enter jumps to the box and Esc goes back to walking. Folded,
 * the last few lines stay on screen.
 */
function DeskChat() {
  const [open, setOpen] = useState(true)
  const [draft, setDraft] = useState('')
  const { entries, unread, markRead, mine } = useChat()
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const focusWanted = useRef(false)

  // While the log is on screen, the newest line stays in view and nothing counts as unread.
  useEffect(() => {
    const box = log.current
    if (!open || !box) return
    markRead()
    // Tells the size at once, then whenever a lower window leaves less of the log.
    const observer = new ResizeObserver(() => box.scrollTo({ top: box.scrollHeight }))
    observer.observe(box)
    return () => observer.disconnect()
  }, [open, entries, markRead])

  useEffect(() => {
    if (!open || !focusWanted.current) return
    focusWanted.current = false
    input.current?.focus()
  }, [open])

  // Enter anywhere in the world starts typing, the way it does in most games.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Enter' || event.repeat || event.defaultPrevented || isTyping(event.target)) return
      // Enter on a focused button or inside a dialog already means something.
      if (event.target instanceof Element && event.target.closest('button, a, [role="dialog"], [role="menu"]')) return
      if (isPaused(useUiStore.getState())) return
      event.preventDefault()
      focusWanted.current = true
      setOpen(true)
      input.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (!open) {
    return (
      <div className="flex max-w-[min(20rem,calc(100vw-7.5rem))] flex-col items-start gap-2">
        <RecentLines entries={entries} mine={mine} />
        <ChatButton unread={unread} onClick={() => setOpen(true)} />
      </div>
    )
  }

  return (
    <section aria-label="채팅" className="pointer-events-auto flex min-h-27 w-72 max-w-[calc(100vw-7.5rem)] flex-col rounded-xl border bg-card/80 text-sm text-card-foreground shadow-lg backdrop-blur">
      <header className="flex items-center justify-between border-b px-3 py-1.5">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold">
          <MessageCircle className="size-3.5" aria-hidden />
          채팅
        </h2>
        <Button type="button" variant="ghost" size="icon-xs" aria-label="채팅 접기" onClick={() => setOpen(false)}>
          <ChevronDown />
        </Button>
      </header>
      <div ref={log} role="log" aria-live="polite" aria-label="대화 내용" className="flex h-40 flex-col gap-1 overflow-y-auto sm:h-56 overscroll-contain px-3 py-2 select-text">
        {entries.length === 0 ? (
          <p className="text-xs text-muted-foreground">아직 대화가 없어요. 먼저 인사해 보세요!</p>
        ) : (
          entries.map((entry) => <Line key={entry.key} entry={entry} mine={mine(entry)} />)
        )}
      </div>
      <div className="border-t p-2">
        <ChatForm input={input} draft={draft} setDraft={setDraft} holdFocus={false} />
      </div>
    </section>
  )
}

type PhoneMode = 'folded' | 'phrases' | 'typing'

/**
 * On touch screens the chat stays small: the last few lines over the scene, a chat button, and a
 * row of quick phrases that send with one tap. Opening the chat means typing, so the keyboard comes
 * up at once and the stick and jump button step aside; when the keyboard goes away the chat folds
 * up again, so it never sits over the character.
 */
function PhoneChat() {
  const [mode, setMode] = useState<PhoneMode>('folded')
  const [draft, setDraft] = useState('')
  const { status, entries, unread, markRead, mine } = useChat()
  const setChatTyping = useUiStore((state) => state.setChatTyping)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const typing = mode === 'typing'
  const online = status === 'online'

  useEffect(() => {
    setChatTyping(typing)
  }, [typing, setChatTyping])
  useEffect(() => () => setChatTyping(false), [setChatTyping])

  useEffect(() => {
    if (!typing) return
    log.current?.scrollTo({ top: log.current.scrollHeight })
    markRead()
  }, [typing, entries, markRead])

  // The keyboard only comes up for a focus inside the tap itself, so render the box first, then focus it.
  const startTyping = () => {
    flushSync(() => setMode('typing'))
    input.current?.focus()
  }

  const say = (phrase: string) => {
    if (sendChat(phrase) && mode === 'phrases') setMode('folded')
  }

  const phrases = (single: boolean) => (
    <ul
      id="quick-phrases"
      aria-label="빠른 말"
      className={cn(
        'pointer-events-auto flex gap-1.5',
        single
          ? 'overflow-x-auto overscroll-contain [mask-image:linear-gradient(to_right,black_85%,transparent)] pr-[15%] [scrollbar-width:none]'
          : 'flex-wrap low:flex-nowrap low:overflow-x-auto low:overscroll-contain low:[scrollbar-width:none]',
      )}
    >
      {QUICK_PHRASES.map((phrase) => (
        <li key={phrase} className="shrink-0">
          <button
            type="button"
            disabled={!online}
            {...(typing ? keepFocus : {})}
            onClick={() => say(phrase)}
            className="rounded-full border bg-card/85 px-3 py-1.5 text-xs font-medium shadow backdrop-blur outline-none low:px-2 active:bg-primary active:text-primary-foreground disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {phrase}
          </button>
        </li>
      ))}
    </ul>
  )

  if (typing) {
    return (
      <section
        aria-label="채팅"
        className="pointer-events-auto flex w-[calc(100vw-6rem)] max-w-sm flex-col gap-1.5 text-sm"
        onBlur={(event) => {
          // Focus left the chat (the keyboard was put away, or the scene was tapped): fold it up.
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMode('folded')
        }}
      >
        {/* With the keyboard up only a strip of the world is left, the character in its middle: the
            conversation goes to the top, under the HUD header (placed against the HUD layer, like
            the welcome message), and the box stays at the bottom. With the phone held sideways there
            is no room for it: a screen reader still reads it out, and the last lines are back as soon
            as the keyboard goes. */}
        <div
          ref={log}
          role="log"
          aria-live="polite"
          aria-label="대화 내용"
          className="absolute inset-x-4 top-[calc(max(1rem,env(safe-area-inset-top))+4rem)] mx-auto flex max-h-[3.6rem] max-w-sm flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-lg bg-card/70 px-2.5 py-1.5 text-xs shadow backdrop-blur-sm select-text low:sr-only"
        >
          {entries.length === 0 ? (
            <p className="text-muted-foreground">아직 대화가 없어요. 먼저 인사해 보세요!</p>
          ) : (
            entries.map((entry) => <Line key={entry.key} entry={entry} mine={mine(entry)} />)
          )}
        </div>
        {phrases(true)}
        <div className="rounded-xl border bg-card/85 p-1.5 shadow-lg backdrop-blur">
          <ChatForm input={input} draft={draft} setDraft={setDraft} holdFocus>
            <Button type="button" variant="ghost" size="icon" aria-label="채팅 접기" onClick={() => setMode('folded')}>
              <ChevronDown />
            </Button>
          </ChatForm>
        </div>
      </section>
    )
  }

  return (
    <div className={cn('flex max-w-[min(20rem,calc(100vw-7.5rem))] flex-col items-start gap-2', mode === 'phrases' && 'low:max-w-full')}>
      {mode === 'phrases' ? phrases(false) : <RecentLines entries={entries} mine={mine} />}
      <div className="flex gap-1.5">
        <ChatButton unread={unread} onClick={startTyping} />
        <button
          type="button"
          aria-expanded={mode === 'phrases'}
          aria-controls="quick-phrases"
          onClick={() => setMode(mode === 'phrases' ? 'folded' : 'phrases')}
          className={cn(
            'pointer-events-auto flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium shadow-lg backdrop-blur outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            mode === 'phrases' ? 'bg-primary text-primary-foreground' : 'bg-card/80 hover:bg-accent',
          )}
        >
          <Smile className="size-4" aria-hidden />
          빠른 말
        </button>
      </div>
    </div>
  )
}

/** Chat with everyone in the world: a side panel with a keyboard, a small folding one on touch screens. */
export function ChatPanel() {
  return useCoarsePointer() ? <PhoneChat /> : <DeskChat />
}
