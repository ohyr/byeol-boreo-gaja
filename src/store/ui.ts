import { create } from 'zustand'
import { exposeDebug } from '@/lib/debug'
import type { BuildingId, Vec3 } from '@/scenes/world/world-data'

interface UiState {
  /** True once the scene (models, textures and the physics engine) has mounted. */
  sceneReady: boolean
  /** NPC whose dialog is open. */
  dialogNpc: BuildingId | null
  /** NPC close enough to talk to with the keyboard. */
  nearNpc: BuildingId | null
  guideOpen: boolean
  soundOpen: boolean
  /** Typing a chat line on a touch screen: the keyboard covers the stick and jump button, so they step aside. */
  chatTyping: boolean
  /** Where the player stood when they went into a building; they come back out at the same spot. */
  returnPoint: Vec3 | null
  /** The welcome message is shown once, not every time the player walks back out of a building. */
  welcomed: boolean
  openDialog: (id: BuildingId) => void
  closeDialog: () => void
  setNearNpc: (id: BuildingId | null) => void
  setGuideOpen: (open: boolean) => void
  setSoundOpen: (open: boolean) => void
  setChatTyping: (typing: boolean) => void
  setSceneReady: (ready: boolean) => void
  setReturnPoint: (point: Vec3 | null) => void
  setWelcomed: (welcomed: boolean) => void
  /** Back to a clean slate when the world is left. */
  resetWorld: () => void
}

const WORLD_DEFAULTS = { sceneReady: false, dialogNpc: null, nearNpc: null, guideOpen: false, soundOpen: false, chatTyping: false } as const

export const useUiStore = create<UiState>((set) => ({
  ...WORLD_DEFAULTS,
  returnPoint: null,
  welcomed: false,
  openDialog: (id) => set({ dialogNpc: id }),
  closeDialog: () => set({ dialogNpc: null }),
  setNearNpc: (id) => set((state) => (state.nearNpc === id ? state : { nearNpc: id })),
  setGuideOpen: (open) => set({ guideOpen: open }),
  setSoundOpen: (open) => set({ soundOpen: open }),
  setChatTyping: (typing) => set({ chatTyping: typing }),
  setSceneReady: (ready) => set({ sceneReady: ready }),
  setReturnPoint: (point) => set({ returnPoint: point }),
  setWelcomed: (welcomed) => set({ welcomed }),
  resetWorld: () => set(WORLD_DEFAULTS),
}))

/** The player stands still while any dialog is in front of the scene. */
export function isPaused(state: Pick<UiState, 'dialogNpc' | 'guideOpen' | 'soundOpen'>): boolean {
  return state.dialogNpc !== null || state.guideOpen || state.soundOpen
}

exposeDebug('ui', useUiStore)
