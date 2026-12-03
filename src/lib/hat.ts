/** What the mascot can wear on its head. The one in the logo wears the crown. */
export const HATS = [
  { id: 'crown', label: '왕관' },
  { id: 'witch', label: '마녀 모자' },
  { id: 'bunny', label: '토끼 귀' },
  { id: 'star', label: '별 머리띠' },
] as const

export type HatId = (typeof HATS)[number]['id']

export const DEFAULT_HAT: HatId = 'crown'

/** The hat with this id, or the crown when the id is missing or not one of ours. */
export function hatOf(id: unknown) {
  return HATS.find((hat) => hat.id === id) ?? HATS[0]
}
