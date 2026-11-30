import { create } from 'zustand'
import type { BuildingId } from '@/scenes/world/world-data'

interface UiState {
  /** True once the scene (models, textures and the physics engine) has mounted. */
  sceneReady: boolean
  /** NPC whose dialog is open. */
  dialogNpc: BuildingId | null
  /** NPC close enough to talk to with the keyboard. */
  nearNpc: BuildingId | null
  guideOpen: boolean
  soundOpen: boolean
  openDialog: (id: BuildingId) => void
  closeDialog: () => void
  setNearNpc: (id: BuildingId | null) => void
  setGuideOpen: (open: boolean) => void
  setSoundOpen: (open: boolean) => void
  setSceneReady: (ready: boolean) => void
  /** Back to a clean slate when the world is left. */
  resetWorld: () => void
}

const WORLD_DEFAULTS = { sceneReady: false, dialogNpc: null, nearNpc: null, guideOpen: false, soundOpen: false } as const

export const useUiStore = create<UiState>((set) => ({
  ...WORLD_DEFAULTS,
  openDialog: (id) => set({ dialogNpc: id }),
  closeDialog: () => set({ dialogNpc: null }),
  setNearNpc: (id) => set((state) => (state.nearNpc === id ? state : { nearNpc: id })),
  setGuideOpen: (open) => set({ guideOpen: open }),
  setSoundOpen: (open) => set({ soundOpen: open }),
  setSceneReady: (ready) => set({ sceneReady: ready }),
  resetWorld: () => set(WORLD_DEFAULTS),
}))

/** The player stands still while any dialog is in front of the scene. */
export function isPaused(state: Pick<UiState, 'dialogNpc' | 'guideOpen' | 'soundOpen'>): boolean {
  return state.dialogNpc !== null || state.guideOpen || state.soundOpen
}
