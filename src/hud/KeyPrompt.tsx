import { useEffect, useRef, type ReactNode } from 'react'

interface KeyPromptProps {
  /** Shown, and listening for the key, only while true. */
  active: boolean
  onActivate: () => void
  children: ReactNode
}

/** "Press E to …" pill at the bottom of the screen. */
export function KeyPrompt({ active, onActivate, children }: KeyPromptProps) {
  const handler = useRef(onActivate)
  useEffect(() => {
    handler.current = onActivate
  }, [onActivate])

  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'KeyE' || event.repeat) return
      event.preventDefault()
      handler.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])

  if (!active) return null

  return (
    <div className="flex items-center gap-2 rounded-full border bg-card/90 px-4 py-2 text-sm shadow-lg backdrop-blur">
      <kbd className="rounded-md bg-primary px-2 py-0.5 font-sans text-xs font-bold text-primary-foreground">E</kbd>
      <span>{children}</span>
    </div>
  )
}
