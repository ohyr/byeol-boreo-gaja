import { useEffect } from 'react'
import { keyboardFit } from '@/lib/keyboard-fit'

/**
 * While an on-screen keyboard is up, fits the app into the part of the screen above it (see
 * `keyboardFit`). Sets `data-keyboard` on <html> and the visible box as CSS variables; the
 * stylesheet does the rest. Mount once, at the top of the app.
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

    update()
    visual.addEventListener('resize', update)
    visual.addEventListener('scroll', update)
    return () => {
      visual.removeEventListener('resize', update)
      visual.removeEventListener('scroll', update)
    }
  }, [])
}
