/** Longest nickname that still fits the HUD chip (and, later, a chat line). */
export const NICKNAME_MAX_LENGTH = 16

// The same pool the 2022 version drew from.
const ANIMALS = ['곰돌이', '낙타', '갱얼쥐', '호모사피엔스'] as const

/**
 * Default nickname offered at the door, e.g. "익명의 낙타". The 2022 version put a random "#4209"
 * after it; now the room adds a "#2" only to a name somebody is already using (unique-name.ts).
 */
export function randomNickname(random: () => number = Math.random): string {
  const animal = ANIMALS[Math.floor(random() * ANIMALS.length)] ?? ANIMALS[0]
  return `익명의 ${animal}`
}

/** Trims the ends and collapses runs of whitespace. */
export function normalizeNickname(input: string): string {
  return input.trim().replace(/\s+/g, ' ')
}

export function isValidNickname(input: string): boolean {
  const nickname = normalizeNickname(input)
  return nickname.length > 0 && [...nickname].length <= NICKNAME_MAX_LENGTH
}
