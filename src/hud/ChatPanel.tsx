import { ChevronDown, MessageCircle, Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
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

const PLACEHOLDER = {
  idle: '월드에 들어오는 중…',
  connecting: '연결하는 중…',
  online: '메시지 입력 (Enter)',
  offline: '연결이 끊겼어요. 다시 연결하는 중…',
  full: '방이 가득 차서 채팅을 쓸 수 없어요',
} as const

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

/**
 * Chat with everyone in the world. Open by default with a keyboard (Enter jumps to the box, Esc
 * goes back to walking); on touch screens it starts as a small button so it stays out of the way
 * of the stick.
 */
export function ChatPanel() {
  const coarse = useCoarsePointer()
  const [chosen, setChosen] = useState<boolean | null>(null)
  const open = chosen ?? !coarse
  const [draft, setDraft] = useState('')
  const status = useRoomStore((state) => state.status)
  const entries = useRoomStore((state) => state.entries)
  const unread = useRoomStore((state) => state.unread)
  const selfId = useRoomStore((state) => state.selfId)
  const markRead = useRoomStore((state) => state.markRead)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const focusWanted = useRef(false)

  // While the log is on screen, the newest line stays in view and nothing counts as unread.
  useEffect(() => {
    if (!open) return
    log.current?.scrollTo({ top: log.current.scrollHeight })
    markRead()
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
      setChosen(true)
      input.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim() === '') {
      input.current?.blur()
      return
    }
    if (!sendChat(draft)) return
    setDraft('')
    // With a keyboard, hand the keys back to walking; on a phone, keep the keyboard up for the next line.
    if (!coarse) input.current?.blur()
  }

  if (!open) {
    // The last few lines stay on screen, so a conversation can be followed without opening the
    // chat (which on a phone would cover the character). They let touches through to the canvas.
    const recent = entries.slice(-FOLDED_LINES)
    return (
      <div className="flex max-w-[min(20rem,calc(100vw-7.5rem))] flex-col items-start gap-2">
        {recent.length > 0 && (
          <div aria-hidden className="pointer-events-none flex max-w-full flex-col gap-0.5 rounded-lg bg-card/60 px-2.5 py-1.5 text-xs shadow backdrop-blur-sm">
            {recent.map((entry, index) => (
              <div
                key={entry.key}
                className={cn('line-clamp-2 break-words', FOLDED_FADE[FOLDED_LINES - recent.length + index], index === recent.length - 1 && 'animate-in fade-in slide-in-from-bottom-1 duration-300')}
              >
                <Line entry={entry} mine={entry.id !== undefined && entry.id === selfId} />
              </div>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setChosen(true)}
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
      </div>
    )
  }

  return (
    <section aria-label="채팅" className="pointer-events-auto flex w-72 max-w-[calc(100vw-7.5rem)] flex-col rounded-xl border bg-card/80 text-sm text-card-foreground shadow-lg backdrop-blur">
      <header className="flex items-center justify-between border-b px-3 py-1.5">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold">
          <MessageCircle className="size-3.5" aria-hidden />
          채팅
        </h2>
        <Button type="button" variant="ghost" size="icon-xs" aria-label="채팅 접기" onClick={() => setChosen(false)}>
          <ChevronDown />
        </Button>
      </header>
      <div ref={log} role="log" aria-live="polite" aria-label="대화 내용" className="flex h-40 flex-col sm:h-56 gap-1 overflow-y-auto overscroll-contain px-3 py-2 select-text">
        {entries.length === 0 ? (
          <p className="text-xs text-muted-foreground">아직 대화가 없어요. 먼저 인사해 보세요!</p>
        ) : (
          entries.map((entry) => <Line key={entry.key} entry={entry} mine={entry.id !== undefined && entry.id === selfId} />)
        )}
      </div>
      <form onSubmit={submit} className="flex items-center gap-1.5 border-t p-2">
        <Input
          ref={input}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') event.currentTarget.blur()
          }}
          maxLength={CHAT_MAX_LENGTH}
          disabled={status !== 'online'}
          placeholder={status === 'online' && coarse ? '메시지 입력' : PLACEHOLDER[status]}
          aria-label="채팅 메시지"
          autoComplete="off"
          enterKeyHint="send"
          className="select-text"
        />
        <Button type="submit" size="icon" aria-label="보내기" disabled={status !== 'online' || draft.trim() === ''}>
          <Send />
        </Button>
      </form>
    </section>
  )
}
