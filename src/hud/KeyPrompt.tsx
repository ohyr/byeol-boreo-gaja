import { useEffect, useRef, type ReactNode } from 'react'
import { useCoarsePointer } from '@/hooks/useCoarsePointer'
import { isTyping } from '@/scenes/shared/controls'

interface KeyPromptProps {
  /** Shown, and listening for the key, only while true. */
  active: boolean
  onActivate: () => void
  children: ReactNode
}

/** "Press E to …" pill at the bottom of the screen. It is also a button, for mice and fingers. */
export function KeyPrompt({ active, onActivate, children }: KeyPromptProps) {
  const coarse = useCoarsePointer()
  const handler = useRef(onActivate)
  useEffect(() => {
    handler.current = onActivate
  }, [onActivate])

  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent) => {
      // An E typed into the chat box is a letter, not the interact key.
      if (event.code !== 'KeyE' || event.repeat || isTyping(event.target)) return
      event.preventDefault()
      handler.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])

  if (!active) return null

  return (
    <button
      type="button"
      onClick={() => handler.current()}
      className="pointer-events-auto flex items-center gap-2 rounded-full border bg-card/90 px-4 py-2 text-sm shadow-lg backdrop-blur outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {coarse ? (
        <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">탭</span>
      ) : (
        <kbd className="rounded-md bg-primary px-2 py-0.5 font-sans text-xs font-bold text-primary-foreground">E</kbd>
      )}
      <span>{children}</span>
    </button>
  )
}
