import { create } from 'zustand'
import type { TelescopeId } from '@/data/telescopes'
import { exposeDebug } from '@/lib/debug'

/** Things in the museum the player can walk up to and use. */
export type MuseumTarget = 'exit' | 'elevator' | `telescope:${TelescopeId}` | `picture:${string}`

interface MuseumState {
  /** What the player is standing next to. */
  near: MuseumTarget | null
  /** Telescope whose description is open. */
  exhibit: TelescopeId | null
  /** Gallery picture that is open. */
  picture: string | null
  elevatorOpen: boolean
  /** Set when the player uses the door; the page reacts by going back to the world. */
  leaving: boolean
  setNear: (target: MuseumTarget | null) => void
  /** Use a target: open its dialog, call the lift, or leave. */
  activate: (target: MuseumTarget) => void
  closeDialogs: () => void
  reset: () => void
}

const INITIAL = { near: null, exhibit: null, picture: null, elevatorOpen: false, leaving: false } as const

export const useMuseumStore = create<MuseumState>((set) => ({
  ...INITIAL,
  setNear: (target) => set((state) => (state.near === target ? state : { near: target })),
  activate: (target) => {
    if (target === 'exit') set({ leaving: true })
    else if (target === 'elevator') set({ elevatorOpen: true })
    else if (target.startsWith('telescope:')) set({ exhibit: target.slice('telescope:'.length) as TelescopeId })
    else set({ picture: target.slice('picture:'.length) })
  },
  closeDialogs: () => set({ exhibit: null, picture: null, elevatorOpen: false }),
  reset: () => set(INITIAL),
}))

/** The player stands still while a museum dialog is open. */
export function museumPaused(): boolean {
  const state = useMuseumStore.getState()
  return state.exhibit !== null || state.picture !== null || state.elevatorOpen
}

exposeDebug('museum', useMuseumStore)
