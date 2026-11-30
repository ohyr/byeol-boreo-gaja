/** Scarf colours to choose from: the nine colours the 2022 character select offered. */
export const SCARF_COLORS = [
  { id: 'red', label: '빨간색', hex: '#e5484d' },
  { id: 'orange', label: '주황색', hex: '#f76b15' },
  { id: 'yellow', label: '노란색', hex: '#f5c518' },
  { id: 'green', label: '초록색', hex: '#46a758' },
  { id: 'blue', label: '파란색', hex: '#3e7bfa' },
  { id: 'purple', label: '보라색', hex: '#8e4ec6' },
  { id: 'pink', label: '분홍색', hex: '#e93d82' },
  { id: 'white', label: '흰색', hex: '#eeeee8' },
  { id: 'black', label: '검은색', hex: '#22242e' },
] as const

export type ScarfColorId = (typeof SCARF_COLORS)[number]['id']

/** The mascot in the logo wears yellow. */
export const DEFAULT_SCARF: ScarfColorId = 'yellow'

export function scarfColor(id: ScarfColorId | null) {
  return SCARF_COLORS.find((color) => color.id === (id ?? DEFAULT_SCARF)) ?? SCARF_COLORS[2]
}
