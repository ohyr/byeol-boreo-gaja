import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useSessionStore } from '@/store/session'
import { setAmbientLevel, setAmbientTheme, startAmbient, stopAmbient } from './ambient'
import { themeForPath } from './music'

/** Plays the music for the current place while the calling layout is mounted, at the visitor's chosen level. */
export function useAmbientSound(): void {
  const volume = useSessionStore((session) => session.volume)
  const muted = useSessionStore((session) => session.muted)
  const { pathname } = useLocation()

  // Before starting, so the first notes are already the right piece.
  useEffect(() => {
    setAmbientTheme(themeForPath(pathname))
  }, [pathname])

  useEffect(() => {
    startAmbient()
    return stopAmbient
  }, [])

  useEffect(() => {
    setAmbientLevel(volume, muted)
  }, [volume, muted])
}
