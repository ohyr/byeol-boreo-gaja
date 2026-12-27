import { useEffect } from 'react'
import { keyboardFit } from '@/lib/keyboard-fit'

/**
 * Brings the box being typed in to the middle of its dialog. Above the keyboard of a phone held
 * sideways, a dialog has room for no more than a line or two, and that line should be this one.
 */
function showTyping(): void {
  const typing = document.activeElement
  if (typing?.closest("[data-slot='dialog-content']")) typing.scrollIntoView({ block: 'center' })
}

/**
 * While an on-screen keyboard is up, fits the app into the part of the screen above it (see
 * `keyboardFit`). Sets `data-keyboard` on <html> and the visible box as CSS variables for the
 * stylesheet, and scrolls an open dialog to the box being typed in. Mount once, at the top of the app.
 */
export function useKeyboardFit(): void {
  useEffect(() => {
    const visual = window.visualViewport
    if (!visual) return
    const root = document.documentElement

    const update = () => {
      const fit = keyboardFit(root.clientHeight, visual)
      if (fit) {
        root.dataset.keyboard = ''
        root.style.setProperty('--visible-top', `${fit.top}px`)
        root.style.setProperty('--visible-height', `${fit.height}px`)
      } else if ('keyboard' in root.dataset) {
        delete root.dataset.keyboard
        root.style.removeProperty('--visible-top')
        root.style.removeProperty('--visible-height')
      }
    }

    // Only when the keyboard comes up or changes, not on every scroll: that would pull the dialog back
    // from under the finger of someone on the way to its buttons.
    const resize = () => {
      update()
      if ('keyboard' in root.dataset) showTyping()
    }

    update()
    visual.addEventListener('resize', resize)
    visual.addEventListener('scroll', update)
    return () => {
      visual.removeEventListener('resize', resize)
      visual.removeEventListener('scroll', update)
    }
  }, [])
}
