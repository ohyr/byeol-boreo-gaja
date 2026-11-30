import { useEffect } from 'react'
import { useUiStore } from '@/store/ui'

/**
 * Put this inside a scene's <Suspense> (and <Physics>). It mounts with the rest of the scene once
 * every model, texture and the physics engine is in, which is the moment the loading screen can leave.
 */
export function SceneReady() {
  useEffect(() => {
    useUiStore.getState().setSceneReady(true)
    return () => useUiStore.getState().resetWorld()
  }, [])
  return null
}
