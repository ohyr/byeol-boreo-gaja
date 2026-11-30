/** Longest nickname that still fits the HUD chip (and, later, a chat line). */
export const NICKNAME_MAX_LENGTH = 16

// The same pool the 2022 version drew from.
const ANIMALS = ['곰돌이', '낙타', '갱얼쥐', '호모사피엔스'] as const

/** Default nickname offered at the door, e.g. "익명의 낙타 #4209". */
export function randomNickname(random: () => number = Math.random): string {
  const animal = ANIMALS[Math.floor(random() * ANIMALS.length)] ?? ANIMALS[0]
  const number = Math.floor(random() * 10000)
  return `익명의 ${animal} #${number}`
}

/** Trims the ends and collapses runs of whitespace. */
export function normalizeNickname(input: string): string {
  return input.trim().replace(/\s+/g, ' ')
}

export function isValidNickname(input: string): boolean {
  const nickname = normalizeNickname(input)
  return nickname.length > 0 && [...nickname].length <= NICKNAME_MAX_LENGTH
}
