import { create } from 'zustand'
import { exposeDebug } from '@/lib/debug'
import type { Flag } from '@/lib/flags'

/** Things on the moon the player can walk up to and use. */
export type MoonTarget = 'rabbit' | 'pilot' | `flag:${string}`

/** Which conversation is open: the rabbit's welcome, its quiz, or the pilot's offer to fly home. */
export type MoonDialog = 'welcome' | 'quiz' | 'home' | null

interface MoonState {
  near: MoonTarget | null
  dialog: MoonDialog
  /** Flag being read. */
  flagId: string | null
  /** Every flag there is, newest first. */
  flags: readonly Flag[]
  setNear: (target: MoonTarget | null) => void
  activate: (target: MoonTarget) => void
  setDialog: (dialog: MoonDialog) => void
  closeFlag: () => void
  setFlags: (flags: readonly Flag[]) => void
  reset: () => void
}

const INITIAL = { near: null, dialog: null, flagId: null } as const

export const useMoonStore = create<MoonState>((set) => ({
  ...INITIAL,
  flags: [],
  setNear: (target) => set((state) => (state.near === target ? state : { near: target })),
  activate: (target) => {
    if (target === 'rabbit') set({ dialog: 'welcome' })
    else if (target === 'pilot') set({ dialog: 'home' })
    else set({ flagId: target.slice('flag:'.length) })
  },
  setDialog: (dialog) => set({ dialog }),
  closeFlag: () => set({ flagId: null }),
  setFlags: (flags) => set({ flags }),
  reset: () => set({ ...INITIAL, flags: [] }),
}))

/** The player stands still while a conversation or a flag is open. */
export function moonPaused(): boolean {
  const state = useMoonStore.getState()
  return state.dialog !== null || state.flagId !== null
}

exposeDebug('moon', useMoonStore)
