import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { DEFAULT_HAT, hatOf, type HatId } from '@/lib/hat'
import { normalizeNickname } from '@/lib/nickname'
import type { ScarfColorId } from '@/lib/scarf'

interface SessionState {
  nickname: string
  /** Null until the visitor has picked one on the character page. */
  scarf: ScarfColorId | null
  /** What the mascot wears on its head: the crown until the visitor picks something else. */
  hat: HatId
  /** The world guide opens by itself only the first time. */
  guideSeen: boolean
  /** Background sound level, 0 to 1. */
  volume: number
  muted: boolean
  enter: (nickname: string) => void
  chooseLook: (scarf: ScarfColorId, hat: HatId) => void
  markGuideSeen: () => void
  setVolume: (volume: number) => void
  setMuted: (muted: boolean) => void
  /** "종료하기": forget who the visitor is, keep their sound settings. */
  leave: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      nickname: '',
      scarf: null,
      hat: DEFAULT_HAT,
      guideSeen: false,
      volume: 0.4,
      muted: false,
      enter: (nickname) => set({ nickname: normalizeNickname(nickname) }),
      chooseLook: (scarf, hat) => set({ scarf, hat: hatOf(hat).id }),
      markGuideSeen: () => set({ guideSeen: true }),
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
      setMuted: (muted) => set({ muted }),
      leave: () => set({ nickname: '', scarf: null, hat: DEFAULT_HAT }),
    }),
    {
      name: 'byeol-boreo-gaja',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ nickname, scarf, hat, guideSeen, volume, muted }) => ({ nickname, scarf, hat, guideSeen, volume, muted }),
    },
  ),
)
