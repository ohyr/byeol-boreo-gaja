import { useEffect } from 'react'
import { useSessionStore } from '@/store/session'
import { setAmbientLevel, startAmbient, stopAmbient } from './ambient'

/** Plays the background pad while the calling page is mounted, at the visitor's chosen level. */
export function useAmbientSound(): void {
  const volume = useSessionStore((session) => session.volume)
  const muted = useSessionStore((session) => session.muted)

  useEffect(() => {
    startAmbient()
    return stopAmbient
  }, [])

  useEffect(() => {
    setAmbientLevel(volume, muted)
  }, [volume, muted])
}
