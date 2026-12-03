// Shared by the room server and its tests: must stay free of browser and Workers APIs.

import { NICKNAME_MAX_LENGTH } from '../lib/nickname'

/**
 * A name nobody in `taken` is using: `wanted` itself, or `wanted` with the lowest free number
 * tagged on ("별지기 #2", "별지기 #3", …), the way the 2022 nicknames carried a "#" and a number.
 * A long name is shortened to make room for the tag.
 */
export function uniqueNickname(wanted: string, taken: readonly string[]): string {
  const used = new Set(taken)
  if (!used.has(wanted)) return wanted
  const letters = [...wanted]
  // One of the first `taken.length + 1` numbers is free, so this always returns.
  for (let number = 2; ; number++) {
    const suffix = ` #${number}`
    const candidate = letters.slice(0, NICKNAME_MAX_LENGTH - suffix.length).join('').trimEnd() + suffix
    if (!used.has(candidate)) return candidate
  }
}
