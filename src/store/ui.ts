import { create } from 'zustand'
import type { BuildingId } from '@/scenes/world/world-data'

interface UiState {
  /** True once the scene (models, textures and the physics engine) has mounted. */
  sceneReady: boolean
  /** NPC whose dialog is open. Movement is paused while it is. */
  dialogNpc: BuildingId | null
  /** NPC close enough to talk to with the keyboard. */
  nearNpc: BuildingId | null
  openDialog: (id: BuildingId) => void
  closeDialog: () => void
  setNearNpc: (id: BuildingId | null) => void
  setSceneReady: () => void
}

export const useUiStore = create<UiState>((set) => ({
  sceneReady: false,
  dialogNpc: null,
  nearNpc: null,
  openDialog: (id) => set({ dialogNpc: id }),
  closeDialog: () => set({ dialogNpc: null }),
  setNearNpc: (id) => set((state) => (state.nearNpc === id ? state : { nearNpc: id })),
  setSceneReady: () => set({ sceneReady: true }),
}))
