import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { normalizeNickname } from '@/lib/nickname'
import type { ScarfColorId } from '@/lib/scarf'

interface SessionState {
  nickname: string
  /** Null until the visitor has picked one on the character page. */
  scarf: ScarfColorId | null
  /** The world guide opens by itself only the first time. */
  guideSeen: boolean
  /** Background sound level, 0 to 1. */
  volume: number
  muted: boolean
  enter: (nickname: string) => void
  chooseScarf: (scarf: ScarfColorId) => void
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
      guideSeen: false,
      volume: 0.4,
      muted: false,
      enter: (nickname) => set({ nickname: normalizeNickname(nickname) }),
      chooseScarf: (scarf) => set({ scarf }),
      markGuideSeen: () => set({ guideSeen: true }),
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
      setMuted: (muted) => set({ muted }),
      leave: () => set({ nickname: '', scarf: null }),
    }),
    {
      name: 'byeol-boreo-gaja',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ nickname, scarf, guideSeen, volume, muted }) => ({ nickname, scarf, guideSeen, volume, muted }),
    },
  ),
)
