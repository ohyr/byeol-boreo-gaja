import { useEffect } from 'react'
import { DEFAULT_SCARF } from '@/lib/scarf'
import { playerMotion, playerPosition } from '@/scenes/world/player-state'
import { useSessionStore } from '@/store/session'
import { useUiStore } from '@/store/ui'
import { enterRoom } from './room'

/**
 * Keeps the visitor in the shared world for as long as the world page is open. It joins once the
 * scene is on screen, so nobody is seen standing at the crossing while their own page still loads.
 */
export function useWorldRoom(): void {
  const ready = useUiStore((state) => state.sceneReady)
  const nickname = useSessionStore((session) => session.nickname)
  const scarf = useSessionStore((session) => session.scarf)
  const hat = useSessionStore((session) => session.hat)

  useEffect(() => {
    if (!ready || nickname === '') return
    return enterRoom({
      nickname,
      scarf: scarf ?? DEFAULT_SCARF,
      hat,
      position: () => [playerPosition.x, playerPosition.y, playerPosition.z],
      facing: () => playerMotion.facing,
    })
  }, [ready, nickname, scarf, hat])
}
